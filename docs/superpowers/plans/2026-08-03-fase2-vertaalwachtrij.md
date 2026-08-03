# Plat! Fase 2 — Vertaalwachtrij + beheer + e-mail — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ingelogde gebruikers kunnen zinnen laten vertalen en woorden insturen; beheerders (Ellen) handelen alles af in een beheerscherm; goedgekeurde vertalingen verschijnen in een publieke historie; e-mailnotificaties via Resend (graceful zonder key).

**Architecture:** Zelfde SPA + Supabase-RLS-opzet als fase 1; geen nieuwe migratie nodig (schema dekt alles). Eén Vercel-function `api/notificatie.js` voor e-mail (service role + Resend), fire-and-forget vanuit de client. Beslissingenlog: `docs/superpowers/decisions/2026-08-03-nachtsprint-beslissingen.md` (B2.x).

**Tech Stack:** ongewijzigd (React 19, Vite, Tailwind v4, supabase-js v2, Vitest). Nieuw: Vercel serverless function (Node, ESM), Resend REST API (kale fetch, geen SDK).

## Global Constraints

- Nederlands voor UI/identifiers; Engels voor DB-kolommen; JS + JSDoc (korte Nederlandse JSDoc per export); geen TypeScript.
- Conventional Commits, Nederlandstalige omschrijving. TDD voor pure logica; UI-gedrag met @testing-library waar het loont (statuslabels, guard-gedrag).
- RLS is de beveiligingsgrens; UI-checks zijn alleen UX. Nooit service-role keys in frontend-code.
- Bestaande patronen volgen: dunne querylaag in `src/lib/`, contexts in `src/context/`, `let actief = true`-guards in effects met async setState, `Laden`-component, sobere Tailwind-styling zoals fase 1.
- Insert in `translation_requests` mag ALLEEN de kolommen dialect_id, requester_id, source_text, context_note, is_public bevatten (RLS WITH CHECK verbiedt status/training_eligible/translated_*).
- Versie naar 0.2.0 in de laatste taak.

---

### Task 1: Auth-uitbreiding + dialect-subnavigatie

**Files:** Modify: `src/context/AuthContext.jsx`, `src/context/useAuth.js`, `src/components/Layout.jsx`. Create: `src/components/DialectNav.jsx`. Modify: `src/context/DialectContext.jsx` (DialectNav renderen boven de Outlet). Test: `src/components/DialectNav.test.jsx`.

**Interfaces (Produces):**
- `useAuth()` levert extra: `beheerderVan` (array van dialect-id strings uit dialect_admins van deze gebruiker), `isPlatformAdmin` (boolean uit platform_admins), beide `[]`/`false` zonder login. Laden ervan mag lui na sessie-load; guard met `actief`.
- Helper in useAuth-context: `isBeheerderVan(dialectId) → boolean` (true als dialectId in beheerderVan of isPlatformAdmin).
- `<DialectNav />` (binnen DialectProvider): tabs Woordenboek (`/{slug}/woordenboek`), Vertalingen (`/{slug}/vertalingen`), Vertalen (`/{slug}/vertalen`), Insturen (`/{slug}/insturen`), en Beheer (`/{slug}/beheer`) alleen als `isBeheerderVan(dialect.id)`. Actieve tab visueel gemarkeerd (NavLink).

**Queries:** `dialect_admins` select `dialect_id` eq user_id; `platform_admins` select `user_id` eq user_id (maybeSingle). RLS staat eigen rijen toe.

**Test (DialectNav.test.jsx):** met gemockte contexts: (a) zonder beheerrechten geen Beheer-tab; (b) met dialect-id in beheerderVan wél; (c) isPlatformAdmin=true ook.

**Steps:** failing tests → implementatie → volledige suite + lint + build → commit `feat: beheerrechten in auth-context + dialect-subnavigatie`.

---

### Task 2: Aanvraagflow + mijn aanvragen

**Files:** Create: `src/lib/aanvragen.js`, `src/lib/status.js`, `src/pages/Vertalen.jsx`, `src/pages/MijnAanvragen.jsx`. Modify: `src/App.jsx` (routes `/:dialectSlug/vertalen`, `/mijn-aanvragen`). Test: `src/lib/status.test.js`.

**Interfaces (Produces):**
- `src/lib/status.js`: `STATUS_LABELS` = `{ pending: 'In behandeling', translated: 'Vertaald', rejected: 'Afgewezen' }`; `statusLabel(status) → string` (onbekend → status zelf); `statusKleur(status) → Tailwind-klassenstring` (pending amber, translated emerald, rejected red). TDD.
- `src/lib/aanvragen.js`:
  - `maakAanvraag({ dialectId, requesterId, sourceText, contextNote, isPublic })` → insert met exact de toegestane kolommen, `.select().single()`
  - `getMijnAanvragen()` → select `*, dialects(name, slug)` eq requester_id (auth.uid() via eq op user.id parameter: signature `getMijnAanvragen(userId)`), order created_at desc
  - `getPubliekeVertalingen(dialectId, pagina)` → select source_text, translated_text, translated_at, id (count exact) eq dialect_id, eq status 'translated', eq is_public true, order translated_at desc, range per PAGINA_GROOTTE (hergebruik uit woorden.js)
- `Vertalen.jsx` (route binnen dialect): niet ingelogd → uitleg + link naar /inloggen. Ingelogd: textarea (verplicht), context-veld (optioneel), checkbox "Mag in de publieke historie" default aan, submit → maakAanvraag → successcherm met link naar /mijn-aanvragen; daarna fire-and-forget `stuurNotificatie('nieuwe_aanvraag', aanvraagId)` (import uit Task 5's `src/lib/notificaties.js` — in deze taak nog NIET aanroepen; Task 5 voegt de aanroep toe).
- `MijnAanvragen.jsx` (route buiten dialect, wel ingelogd vereist): lijst eigen aanvragen over alle dialecten (dialectnaam, brontekst afgekapt, statusbadge via statusLabel/statusKleur, vertaling zichtbaar indien translated, afwijsreden indien rejected).

**Steps:** TDD status.js → aanvragen.js + pagina's → suite/lint/build → commit `feat: vertaalaanvraag-flow + mijn aanvragen`.

---

### Task 3: Publieke historie

**Files:** Create: `src/pages/Vertalingen.jsx`. Modify: `src/App.jsx` (route `/:dialectSlug/vertalingen`).

**Gedrag:** publieke lijst (geen login nodig) van vertaalde+publieke aanvragen van het dialect: brontekst → vertaling, datum. Paginering zoals Woordenboek (zelfde knoppenpatroon, PAGINA_GROOTTE). Leeg → "Nog geen vertalingen." CTA-link "Zelf iets laten vertalen →" naar de vertalen-route.

**Steps:** implementatie (gebruikt `getPubliekeVertalingen` uit Task 2) → suite/lint/build → commit `feat: publieke vertalingenhistorie per dialect`.

---

### Task 4: Beheerscherm — wachtrij, woordbeheer, inzendingen + insturen-pagina

**Files:** Create: `src/lib/beheer.js`, `src/pages/Beheer.jsx`, `src/components/BeheerGuard.jsx`, `src/pages/Insturen.jsx`. Modify: `src/App.jsx` (routes `/:dialectSlug/beheer`, `/:dialectSlug/insturen`). Test: `src/components/BeheerGuard.test.jsx` (geen rechten → melding, wel rechten → children).

**Interfaces (Produces):** `src/lib/beheer.js`:
- `getWachtrij(dialectId)` → translation_requests eq dialect_id eq status 'pending' order created_at asc
- `vertaalAanvraag(id, { translatedText, translatedBy, trainingEligible })` → update status 'translated', translated_text, translated_by, translated_at now() (ISO-string client-side), training_eligible
- `wijsAanvraagAf(id, reden)` → update status 'rejected', rejection_reason
- `getInzendingen(dialectId)` → word_submissions eq dialect_id eq status 'pending' order created_at asc
- `keurInzendingGoed(inzending, { dialectWord, dutchMeaning, exampleSentence, partOfSpeech })` → insert woord (met slugify(dialectWord)), daarna update inzending status 'approved' + word_id; bij unieke-constraint-fout op het woord: nette foutmelding teruggeven (geen halve staat: woord-insert eerst, submission-update alleen na succes)
- `wijsInzendingAf(id, reden)` → update status 'rejected' + rejection_reason
- `maakWoord(dialectId, velden)` / `updateWoord(id, velden)` / `getAlleWoorden(dialectId, pagina)` (ook deprecated zichtbaar voor beheer, met status-veld)
- `maakInzending({ dialectId, submittedBy, originalWord, dutchMeaning, contextNote })` → insert word_submissions (alleen toegestane kolommen: status blijft default pending)

**Beheer.jsx:** BeheerGuard eromheen. Drie tabs (lokale state): **Wachtrij** (aanvragen: brontekst, context, aanvraag-datum, is_public-indicator; per aanvraag: textarea vertaling + checkbox "Gebruiken als leermateriaal" default aan + knop Vertalen; knop Afwijzen met reden-prompt), **Woorden** (lijst incl. status + formulier nieuw woord: dialect_word, dutch_meaning, example_sentence, part_of_speech; bewerken inline of via klein formulier; status togglen active/deprecated), **Inzendingen** (pending word_submissions: origineel + toelichting; goedkeurformulier voorgevuld met origineel woord; afwijzen met reden). Na vertalen: fire-and-forget notificatie-aanroep komt in Task 5.

**Insturen.jsx:** ingelogd vereist (zelfde patroon als Vertalen): veld woord (verplicht), betekenis (optioneel), toelichting (optioneel) → maakInzending → bedankt-scherm.

**Steps:** BeheerGuard TDD → lib + pagina's → suite/lint/build → commit `feat: beheerscherm (wachtrij, woorden, inzendingen) + woord insturen`.

---

### Task 5: E-mailnotificaties (Vercel function + client-hook-in)

**Files:** Create: `api/notificatie.js`, `src/lib/notificaties.js`. Modify: `src/pages/Vertalen.jsx` (na maakAanvraag), `src/pages/Beheer.jsx` (na vertalen/afwijzen). Test: geen unit-test op de function (geen runtime lokaal); `src/lib/notificaties.test.js` test dat fetch-fouten stil worden geslikt.

**`src/lib/notificaties.js` (verbatim):**
```js
/** Fire-and-forget notificatie naar de serverless function; fouten worden bewust geslikt (B2.2/B2.5). */
export function stuurNotificatie(type, aanvraagId) {
  return fetch('/api/notificatie', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, aanvraagId }),
  }).catch(() => {})
}
```

**`api/notificatie.js` (verbatim, Vercel Node function):**
```js
// E-mailnotificaties via Resend. Draait alleen op Vercel (B2.2).
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY (optioneel: zonder key wordt gelogd en geskipt, B2.3), MAIL_VAN (default onboarding@resend.dev, B2.4)
import { createClient } from '@supabase/supabase-js'

const TYPES = new Set(['nieuwe_aanvraag', 'aanvraag_vertaald', 'aanvraag_afgewezen'])

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ fout: 'alleen POST' })
  const { type, aanvraagId } = req.body ?? {}
  if (!TYPES.has(type) || !aanvraagId) return res.status(400).json({ fout: 'ongeldig verzoek' })

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  // Server-side waarheid: aanvraag + dialect ophalen; client-input is alleen een verwijzing.
  const { data: aanvraag, error } = await supabase
    .from('translation_requests')
    .select('id, dialect_id, requester_id, source_text, translated_text, rejection_reason, status, dialects(name, slug)')
    .eq('id', aanvraagId)
    .single()
  if (error || !aanvraag) return res.status(404).json({ fout: 'aanvraag niet gevonden' })

  let aan = [], onderwerp = '', tekst = ''
  const site = process.env.SITE_URL || 'https://plat-navy.vercel.app'

  if (type === 'nieuwe_aanvraag') {
    if (aanvraag.status !== 'pending') return res.status(409).json({ fout: 'aanvraag is niet pending' })
    const { data: admins } = await supabase
      .from('dialect_admins').select('user_id').eq('dialect_id', aanvraag.dialect_id)
    const ids = (admins ?? []).map((a) => a.user_id)
    for (const id of ids) {
      const { data } = await supabase.auth.admin.getUserById(id)
      if (data?.user?.email) aan.push(data.user.email)
    }
    onderwerp = `Nieuwe vertaalaanvraag (${aanvraag.dialects.name})`
    tekst = `Er staat een nieuwe vertaalaanvraag klaar:\n\n"${aanvraag.source_text}"\n\nBeheren: ${site}/${aanvraag.dialects.slug}/beheer`
  } else {
    if (!aanvraag.requester_id) return res.status(200).json({ verstuurd: 0, reden: 'geen aanvrager bekend' })
    const { data } = await supabase.auth.admin.getUserById(aanvraag.requester_id)
    if (data?.user?.email) aan.push(data.user.email)
    if (type === 'aanvraag_vertaald') {
      if (aanvraag.status !== 'translated') return res.status(409).json({ fout: 'aanvraag is niet vertaald' })
      onderwerp = `Je vertaling is klaar (${aanvraag.dialects.name})`
      tekst = `"${aanvraag.source_text}"\n\nwerd vertaald als:\n\n"${aanvraag.translated_text}"\n\nBekijk: ${site}/mijn-aanvragen`
    } else {
      if (aanvraag.status !== 'rejected') return res.status(409).json({ fout: 'aanvraag is niet afgewezen' })
      onderwerp = `Je vertaalaanvraag is afgewezen (${aanvraag.dialects.name})`
      tekst = `"${aanvraag.source_text}"\n\nReden: ${aanvraag.rejection_reason || 'geen reden opgegeven'}\n\nBekijk: ${site}/mijn-aanvragen`
    }
  }

  if (aan.length === 0) return res.status(200).json({ verstuurd: 0, reden: 'geen ontvangers' })
  if (!process.env.RESEND_API_KEY) {
    console.log(`[notificatie] RESEND_API_KEY ontbreekt — zou sturen: ${type} → ${aan.join(', ')}`)
    return res.status(200).json({ verstuurd: 0, reden: 'geen RESEND_API_KEY' })
  }

  const antwoord = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_VAN || 'Plat! <onboarding@resend.dev>', to: aan, subject: onderwerp, text: tekst }),
  })
  if (!antwoord.ok) {
    console.error('[notificatie] Resend-fout', antwoord.status, await antwoord.text())
    return res.status(502).json({ fout: 'versturen mislukt' })
  }
  return res.status(200).json({ verstuurd: aan.length })
}
```

**Client-hook-ins:** Vertalen.jsx na succesvolle maakAanvraag → `stuurNotificatie('nieuwe_aanvraag', nieuweAanvraag.id)`; Beheer.jsx na vertaalAanvraag → `'aanvraag_vertaald'`, na wijsAanvraagAf → `'aanvraag_afgewezen'`.

**Steps:** notificaties.js + test (fetch gemockt: reject → resolves zonder throw) → api/notificatie.js → hook-ins → suite/lint/build → commit `feat: e-mailnotificaties via Resend (serverless)`.

---

### Task 6: Versie 0.2.0 + Home-verbetering

**Files:** Modify: `package.json` (0.2.0), `src/pages/Home.jsx` (korte uitleg wat je hier kunt: opzoeken, laten vertalen, insturen — 2-3 zinnen boven de dialectlijst), `README.md` (functies-sectie fase 2 bijwerken).

**Steps:** wijzigingen → suite/lint/build → commit `chore: versie 0.2.0 + home-uitleg en README fase 2`.

---

## Acceptatie fase 2 (uit de spec)

End-to-end: aanvraag indienen → (e-mail als key aanwezig) → beheerder vertaalt in beheerscherm → aanvrager ziet vertaling bij Mijn aanvragen → vertaling verschijnt in publieke historie. Woord insturen → beheerder keurt goed → woord staat in woordenboek.
