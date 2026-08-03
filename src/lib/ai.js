import { supabase } from './supabase'

/** Vraagt een AI-vertaalconcept op voor een aanvraag. Geeft { draft, model, kostenUsd, ... } bij succes of { fout } bij falen; throwt nooit. */
export async function vraagAiConcept(aanvraagId) {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { fout: 'Niet ingelogd.' }

    const response = await fetch('/api/ai-draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ aanvraagId }),
    })

    const body = await response.json()
    if (!response.ok) {
      return { fout: body?.fout ?? 'AI-concept ophalen mislukt.' }
    }
    return body
  } catch {
    return { fout: 'AI-concept ophalen mislukt.' }
  }
}
