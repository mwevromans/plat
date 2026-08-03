# Plat! Fase 3 — AI-testmodus — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development.

**Goal:** Beheerders kunnen bij een pending vertaalaanvraag een AI-conceptvertaling genereren (alleen voor hen zichtbaar), met kostenlogging per aanroep; provider pluggable (Claude API nu, OpenAI-compatible endpoint later).

**Architecture:** Migratie 0002 voegt `ai_drafts` (admin-only concepten) en `ai_calls` (kostenlog) toe. Eén Vercel-function `api/ai-draft.js` (JWT-geverifieerd, service role) bouwt de prompt uit woordenboek + goedgekeurde vertaalparen (spec §6/B3.3), roept de provider aan en logt kosten. Frontend: knop in WachtrijTab die het vertaalveld vult. Beslissingen: B3.x in `docs/superpowers/decisions/2026-08-03-nachtsprint-beslissingen.md`.

**Tech Stack:** + `@anthropic-ai/sdk` (dependency). Vitest voor pure functies in `api/_lib/` (underscore-prefix = niet geëxposeerd als endpoint door Vercel).

## Global Constraints

- Nederlands identifiers/UI; Engelse DB-kolommen; JS + korte NL JSDoc; Conventional Commits NL.
- RLS: `ai_drafts`/`ai_calls` uitsluitend leesbaar voor dialect-admins (via `is_dialect_admin`); INSERT/UPDATE alleen server-side via service role (geen policies voor authenticated nodig behalve SELECT).
- Claude-aanroep per claude-api-skill: model default `claude-opus-5` (env `AI_MODEL`), GEEN `temperature`, `max_tokens` 2048, non-streaming, `stop_reason === 'refusal'` afhandelen vóór content-lezen.
- Endpoint-autorisatie: Bearer-JWT verplicht → user moet dialect-admin (of platform-admin) zijn van het dialect van de aanvraag, aanvraag moet `pending` zijn, dialect moet `ai_enabled` hebben.
- Versie 0.3.0 in laatste taak.

---

### Task 1: Migratie 0002 — ai_drafts + ai_calls

**Files:** Create: `supabase/migrations/0002_ai.sql`. Modify: `supabase/README.md` (regel toevoegen dat 0002 na 0001 draait).

**SQL (verbatim):**
```sql
-- =============================================================
-- Plat! — migratie 0002 (fase 3: AI-testmodus)
-- ai_drafts: AI-conceptvertalingen, alleen zichtbaar voor beheerders (B3.1)
-- ai_calls: kostenlog per AI-aanroep
-- Schrijven gebeurt uitsluitend server-side met de service role.
-- =============================================================

CREATE TABLE ai_drafts (
    request_id  uuid PRIMARY KEY REFERENCES translation_requests ON DELETE CASCADE,
    dialect_id  uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    draft       text NOT NULL,
    meta        jsonb NOT NULL DEFAULT '{}',
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_calls (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dialect_id   uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    request_id   uuid REFERENCES translation_requests ON DELETE SET NULL,
    called_by    uuid REFERENCES auth.users,
    provider     text NOT NULL,             -- 'anthropic' | 'openai_compatible'
    model        text NOT NULL,
    tokens_in    integer,
    tokens_out   integer,
    cost_usd     numeric(10,6),             -- NULL als prijs onbekend
    duration_ms  integer,
    ok           boolean NOT NULL DEFAULT true,
    error_text   text,
    created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_calls_dialect_idx ON ai_calls (dialect_id, created_at);

ALTER TABLE ai_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_calls  ENABLE ROW LEVEL SECURITY;

-- Alleen beheerders van het dialect mogen lezen; schrijven kan alleen de service role (bypass RLS)
CREATE POLICY ai_drafts_admin_read ON ai_drafts
    FOR SELECT USING (is_dialect_admin(dialect_id));
CREATE POLICY ai_calls_admin_read ON ai_calls
    FOR SELECT USING (is_dialect_admin(dialect_id));
```

**Steps:** schrijf bestand → sanity-read → commit `feat: migratie 0002 — ai_drafts en ai_calls (AI-testmodus)`. (Controller draait de migratie daarna zelf op test+prod via de Management API.)

---

### Task 2: AI-endpoint + pure helpers (TDD)

**Files:** Create: `api/_lib/ai.js` (pure functies), `api/_lib/ai.test.js`, `api/ai-draft.js`. Modify: `package.json` (dependency `@anthropic-ai/sdk`).

**`api/_lib/ai.js` (verbatim):**
```js
// Pure helpers voor het AI-draft-endpoint. Geen I/O — unit-testbaar (fase 3, B3.3).

/** Prijzen per miljoen tokens in USD (input, output); onbekend model → null-kosten. */
export const PRIJZEN_PER_MILJOEN = {
  'claude-opus-5': [5, 25],
  'claude-sonnet-5': [3, 15],
  'claude-haiku-4-5': [1, 5],
}

/** Kosten in USD voor een aanroep; null als het model niet in de prijstabel staat. */
export function berekenKosten(model, tokensIn, tokensOut) {
  const prijs = PRIJZEN_PER_MILJOEN[model]
  if (!prijs || tokensIn == null || tokensOut == null) return null
  return (tokensIn * prijs[0] + tokensOut * prijs[1]) / 1_000_000
}

/** Bouwt de gebruikersprompt uit woordenboek-items, voorbeeldparen en de aanvraag (spec §6). */
export function bouwPrompt({ dialectNaam, woorden, voorbeelden, bronTekst, context }) {
  const delen = [
    `Vertaal de volgende Nederlandse tekst naar het ${dialectNaam} (een Limburgs dialect).`,
    'Gebruik uitsluitend het woordenboek en de voorbeeldvertalingen hieronder als bron voor spelling en woordkeuze.',
    'Antwoord met ALLEEN de vertaling, zonder toelichting.',
  ]
  if (woorden.length > 0) {
    delen.push('\n## Woordenboek (dialectwoord — Nederlandse betekenis)')
    for (const w of woorden) {
      delen.push(`- ${w.dialect_word} — ${w.dutch_meaning}${w.example_sentence ? ` (voorbeeld: ${w.example_sentence})` : ''}`)
    }
  }
  if (voorbeelden.length > 0) {
    delen.push('\n## Eerdere goedgekeurde vertalingen (Nederlands → dialect)')
    for (const v of voorbeelden) {
      delen.push(`- "${v.source_text}" → "${v.translated_text}"`)
    }
  }
  delen.push('\n## Te vertalen tekst')
  delen.push(bronTekst)
  if (context) delen.push(`\n(Context van de aanvrager: ${context})`)
  return delen.join('\n')
}

/** Zoektermen voor de woordenboek-match: unieke woorden van 3+ tekens uit de brontekst. */
export function maakZoektermen(bronTekst) {
  const woorden = (bronTekst ?? '').toLowerCase().match(/[a-zà-ž]{3,}/gi) ?? []
  return [...new Set(woorden)].slice(0, 12)
}
```

**`api/_lib/ai.test.js`:** TDD — cases: berekenKosten (bekend model rekent correct: opus-5 1000 in/500 out → 0.0175; onbekend model → null; null-tokens → null), maakZoektermen (dedupe, korte woorden weg, cap 12, lege input → []), bouwPrompt (bevat dialectnaam, woordenboek-regels, voorbeeldparen, brontekst; zonder woorden/voorbeelden geen lege secties; context optioneel). Schrijf exacte assertions zelf.

**`api/ai-draft.js` (verbatim):**
```js
// AI-conceptvertaling voor beheerders (fase 3). Draait alleen op Vercel.
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, en één van:
//   ANTHROPIC_API_KEY  (provider 'anthropic'; model via AI_MODEL, default claude-opus-5)
//   AI_ENDPOINT_URL    (provider 'openai_compatible', bijv. lokale Ollama; AI_MODEL verplicht)
// Optioneel: AI_MAX_VOORBEELDEN (default 20)
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { berekenKosten, bouwPrompt, maakZoektermen } from './_lib/ai.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ fout: 'alleen POST' })
  const { aanvraagId } = req.body ?? {}
  if (!aanvraagId) return res.status(400).json({ fout: 'aanvraagId ontbreekt' })

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  // Autorisatie: geldige gebruiker die beheerder is van het dialect van de aanvraag (B3.4)
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
  if (!token) return res.status(401).json({ fout: 'niet ingelogd' })
  const { data: userData, error: userFout } = await supabase.auth.getUser(token)
  if (userFout || !userData?.user) return res.status(401).json({ fout: 'ongeldige sessie' })
  const userId = userData.user.id

  const { data: aanvraag } = await supabase
    .from('translation_requests')
    .select('id, dialect_id, source_text, context_note, status, dialects(name, ai_enabled)')
    .eq('id', aanvraagId).single()
  if (!aanvraag) return res.status(404).json({ fout: 'aanvraag niet gevonden' })
  if (aanvraag.status !== 'pending') return res.status(409).json({ fout: 'aanvraag is al afgehandeld' })
  if (!aanvraag.dialects.ai_enabled) return res.status(403).json({ fout: 'AI staat uit voor dit dialect' })

  const [{ data: adminRij }, { data: platformRij }] = await Promise.all([
    supabase.from('dialect_admins').select('user_id').eq('dialect_id', aanvraag.dialect_id).eq('user_id', userId).maybeSingle(),
    supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
  ])
  if (!adminRij && !platformRij) return res.status(403).json({ fout: 'geen beheerder van dit dialect' })

  // Context verzamelen: woordenboek-match + recente goedgekeurde paren (B3.3)
  const zoektermen = maakZoektermen(aanvraag.source_text)
  const maxVoorbeelden = Number(process.env.AI_MAX_VOORBEELDEN ?? 20)
  const [{ data: woorden }, { data: voorbeelden }] = await Promise.all([
    zoektermen.length > 0
      ? supabase.from('words')
          .select('dialect_word, dutch_meaning, example_sentence')
          .eq('dialect_id', aanvraag.dialect_id).eq('status', 'active')
          .textSearch('search_vector', zoektermen.join(' or '), { type: 'websearch', config: 'simple' })
          .limit(15)
      : Promise.resolve({ data: [] }),
    supabase.from('translation_requests')
      .select('source_text, translated_text')
      .eq('dialect_id', aanvraag.dialect_id).eq('status', 'translated').eq('training_eligible', true)
      .order('translated_at', { ascending: false }).limit(maxVoorbeelden),
  ])

  const prompt = bouwPrompt({
    dialectNaam: aanvraag.dialects.name,
    woorden: woorden ?? [],
    voorbeelden: voorbeelden ?? [],
    bronTekst: aanvraag.source_text,
    context: aanvraag.context_note,
  })

  // Provider kiezen (B3.2)
  const start = Date.now()
  let draft, model, provider, tokensIn = null, tokensOut = null
  try {
    if (process.env.ANTHROPIC_API_KEY) {
      provider = 'anthropic'
      model = process.env.AI_MODEL || 'claude-opus-5'
      const anthropic = new Anthropic()
      const antwoord = await anthropic.messages.create({
        model,
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      })
      if (antwoord.stop_reason === 'refusal') throw new Error('model weigerde de aanvraag')
      draft = antwoord.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim()
      tokensIn = antwoord.usage.input_tokens
      tokensOut = antwoord.usage.output_tokens
    } else if (process.env.AI_ENDPOINT_URL) {
      provider = 'openai_compatible'
      model = process.env.AI_MODEL
      if (!model) throw new Error('AI_MODEL is verplicht bij AI_ENDPOINT_URL')
      const antwoord = await fetch(`${process.env.AI_ENDPOINT_URL.replace(/\/$/, '')}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 2048 }),
      })
      if (!antwoord.ok) throw new Error(`endpoint gaf ${antwoord.status}`)
      const json = await antwoord.json()
      draft = (json.choices?.[0]?.message?.content ?? '').trim()
      tokensIn = json.usage?.prompt_tokens ?? null
      tokensOut = json.usage?.completion_tokens ?? null
    } else {
      return res.status(503).json({ fout: 'geen AI-provider geconfigureerd (ANTHROPIC_API_KEY of AI_ENDPOINT_URL)' })
    }
    if (!draft) throw new Error('leeg antwoord van model')
  } catch (e) {
    await supabase.from('ai_calls').insert({
      dialect_id: aanvraag.dialect_id, request_id: aanvraag.id, called_by: userId,
      provider: provider ?? 'onbekend', model: model ?? 'onbekend',
      duration_ms: Date.now() - start, ok: false, error_text: String(e.message ?? e),
    })
    return res.status(502).json({ fout: `AI-aanroep mislukt: ${e.message ?? e}` })
  }

  const kosten = berekenKosten(model, tokensIn, tokensOut)
  await Promise.all([
    supabase.from('ai_drafts').upsert({
      request_id: aanvraag.id, dialect_id: aanvraag.dialect_id, draft,
      meta: { provider, model, tokens_in: tokensIn, tokens_out: tokensOut, cost_usd: kosten },
    }),
    supabase.from('ai_calls').insert({
      dialect_id: aanvraag.dialect_id, request_id: aanvraag.id, called_by: userId,
      provider, model, tokens_in: tokensIn, tokens_out: tokensOut,
      cost_usd: kosten, duration_ms: Date.now() - start, ok: true,
    }),
  ])

  return res.status(200).json({ draft, model, provider, tokensIn, tokensOut, kostenUsd: kosten })
}
```

**Steps:** TDD helpers (RED/GREEN) → npm install @anthropic-ai/sdk → endpoint schrijven → volle suite + lint + build → commit `feat: AI-draft-endpoint met provider-abstractie en kostenlog`.

Let op vitest: de default include pakt `api/_lib/ai.test.js` mogelijk niet — controleer en breid zo nodig `test.include` in vite.config.js uit met `api/**/*.test.js` (naast de defaults).

---

### Task 3: AI-knop in het beheerscherm

**Files:** Create: `src/lib/ai.js`. Modify: `src/components/beheer/WachtrijTab.jsx`. Test: uitbreiding van bestaande tests alleen indien mocks breken; nieuwe test voor lib/ai.js foutpad (fetch niet-ok → { fout }).

**`src/lib/ai.js`:**
- `vraagAiConcept(aanvraagId)` → haalt sessie-token op (zoals src/lib/notificaties.js), POST `/api/ai-draft` met Authorization-header en `{ aanvraagId }`; geeft `{ draft, kostenUsd, model }` bij ok terug of `{ fout }` (uit de JSON-body of generiek); mag nooit throwen. Korte NL JSDoc.

**WachtrijTab:** per pending aanvraag, alleen als `dialect.ai_enabled` (beschikbaar via useDialect): knop "AI-concept" naast het vertaalveld. Klik → knop disabled met "Bezig…" → bij succes: vertaalveld vullen met de draft (bestaande invoer alleen overschrijven na `window.confirm` als het veld niet leeg is) + regel eronder "AI-concept (model, ±$kosten) — controleer vóór goedkeuren"; bij fout: foutmelding tonen (bestaand foutpatroon). De draft is puur een startpunt; goedkeuren blijft de bestaande flow.

**Steps:** lib + test → UI → volle suite + lint + build → commit `feat: AI-conceptknop in beheerwachtrij`.

---

### Task 4: Versie 0.4.0-voorbereiding — versie 0.3.0 + README

**Files:** Modify: `package.json` (0.3.0), `README.md` (AI-testmodus-sectie: hoe werkt het, benodigde env-vars ANTHROPIC_API_KEY/AI_MODEL/AI_ENDPOINT_URL/AI_MAX_VOORBEELDEN, ai_enabled per dialect), `supabase/README.md` indien nog niet gedaan in Task 1.

**Steps:** wijzigingen → suite/lint/build → commit `chore: versie 0.3.0 + README AI-testmodus`.

---

## Acceptatie fase 3 (spec)

Concept alleen zichtbaar voor beheerder (ai_drafts RLS + UI in beheerscherm); kosten gelogd per aanroep (ai_calls); zonder provider-key nette fout; provider wisselbaar via env.
