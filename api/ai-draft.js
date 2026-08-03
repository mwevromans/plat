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

  const { data: aanvraag, error: aanvraagFout } = await supabase
    .from('translation_requests')
    .select('id, dialect_id, source_text, context_note, status, dialects(name, ai_enabled)')
    .eq('id', aanvraagId).single()
  if (aanvraagFout && aanvraagFout.code !== 'PGRST116') return res.status(500).json({ fout: 'databasefout' })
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
  let draft, model, provider, tokensIn, tokensOut
  try {
    if (process.env.ANTHROPIC_API_KEY) {
      provider = 'anthropic'
      model = process.env.AI_MODEL || 'claude-opus-5'
      const anthropic = new Anthropic()
      const antwoord = await anthropic.messages.create({
        model,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      })
      if (antwoord.stop_reason === 'refusal') throw new Error('model weigerde de aanvraag')
      if (antwoord.stop_reason === 'max_tokens') throw new Error('antwoord afgekapt (max_tokens) — probeer opnieuw')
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
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 4096 }),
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
    const { error: callFout } = await supabase.from('ai_calls').insert({
      dialect_id: aanvraag.dialect_id, request_id: aanvraag.id, called_by: userId,
      provider: provider ?? 'onbekend', model: model ?? 'onbekend',
      duration_ms: Date.now() - start, ok: false, error_text: String(e.message ?? e),
    })
    if (callFout) console.error('[ai-draft] opslaan mislukt', callFout)
    return res.status(502).json({ fout: `AI-aanroep mislukt: ${e.message ?? e}` })
  }

  const kosten = berekenKosten(model, tokensIn, tokensOut)
  const [draftRes, callRes] = await Promise.all([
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
  if (draftRes.error || callRes.error) console.error('[ai-draft] opslaan mislukt', draftRes.error, callRes.error)

  return res.status(200).json({ draft, model, provider, tokensIn, tokensOut, kostenUsd: kosten })
}
