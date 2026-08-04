// E-mailnotificaties via Resend. Draait alleen op Vercel (B2.2).
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY (optioneel: zonder key wordt gelogd en geskipt, B2.3), MAIL_VAN (default onboarding@resend.dev, B2.4)
import { createClient } from '@supabase/supabase-js'

const TYPES = new Set(['nieuwe_aanvraag', 'aanvraag_vertaald', 'aanvraag_afgewezen', 'dialect_goedgekeurd'])

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ fout: 'alleen POST' })
  const { type, aanvraagId } = req.body ?? {}
  if (!TYPES.has(type) || !aanvraagId) return res.status(400).json({ fout: 'ongeldig verzoek' })

  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
  if (!token) return res.status(401).json({ fout: 'niet ingelogd' })

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  const { data: { user }, error: userError } = await supabase.auth.getUser(token)
  if (userError || !user) return res.status(401).json({ fout: 'niet ingelogd' })

  const site = process.env.SITE_URL || 'https://plat-navy.vercel.app'

  // dialect_goedgekeurd werkt op dialect_requests (B4.5): alleen platform-admins
  // (die keuren goed) mogen deze triggeren; de aanvrager krijgt de mail.
  if (type === 'dialect_goedgekeurd') {
    const { data: aanvraag, error } = await supabase
      .from('dialect_requests')
      .select('id, requester_id, status, name, dialects(name, slug)')
      .eq('id', aanvraagId)
      .single()
    if (error || !aanvraag) return res.status(404).json({ fout: 'aanvraag niet gevonden' })

    const { data: platformAdmin } = await supabase
      .from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle()
    if (!platformAdmin) return res.status(403).json({ fout: 'geen toegang' })

    if (aanvraag.status !== 'approved') return res.status(409).json({ fout: 'aanvraag is niet goedgekeurd' })
    if (!aanvraag.requester_id) return res.status(200).json({ verstuurd: 0, reden: 'geen aanvrager bekend' })

    const aan = []
    const { data } = await supabase.auth.admin.getUserById(aanvraag.requester_id)
    if (data?.user?.email) aan.push(data.user.email)

    const onderwerp = `Je dialect is goedgekeurd (${aanvraag.name})`
    const tekst = `Je aanvraag voor het dialect "${aanvraag.name}" is goedgekeurd — je bent nu beheerder.\n\nAan de slag: ${site}/${aanvraag.dialects?.slug ?? ''}/beheer`
    return verstuur(res, aan, onderwerp, tekst)
  }

  // Server-side waarheid: aanvraag + dialect ophalen; client-input is alleen een verwijzing.
  const { data: aanvraag, error } = await supabase
    .from('translation_requests')
    .select('id, dialect_id, requester_id, source_text, translated_text, rejection_reason, status, dialects(name, slug)')
    .eq('id', aanvraagId)
    .single()
  if (error || !aanvraag) return res.status(404).json({ fout: 'aanvraag niet gevonden' })

  // Autorisatie: aanvrager mag zijn eigen 'nieuwe_aanvraag' triggeren; vertaald/afgewezen alleen voor beheerders van het dialect.
  if (type === 'nieuwe_aanvraag') {
    if (user.id !== aanvraag.requester_id) return res.status(403).json({ fout: 'geen toegang' })
  } else {
    const [{ data: dialectAdmin }, { data: platformAdmin }] = await Promise.all([
      supabase.from('dialect_admins').select('user_id').eq('dialect_id', aanvraag.dialect_id).eq('user_id', user.id).maybeSingle(),
      supabase.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle(),
    ])
    if (!dialectAdmin && !platformAdmin) return res.status(403).json({ fout: 'geen toegang' })
  }

  let aan = [], onderwerp, tekst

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

  return verstuur(res, aan, onderwerp, tekst)
}

/** Gedeelde verzend-afsluiting: skipt netjes zonder ontvangers of RESEND_API_KEY (B2.3). */
async function verstuur(res, aan, onderwerp, tekst) {
  if (aan.length === 0) return res.status(200).json({ verstuurd: 0, reden: 'geen ontvangers' })
  if (!process.env.RESEND_API_KEY) {
    console.log(`[notificatie] RESEND_API_KEY ontbreekt — zou sturen: "${onderwerp}" → ${aan.join(', ')}`)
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
