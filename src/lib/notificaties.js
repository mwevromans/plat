import { supabase } from './supabase'

/** Fire-and-forget notificatie naar de serverless function; fouten worden bewust geslikt (B2.2/B2.5). */
export async function stuurNotificatie(type, aanvraagId) {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    await fetch('/api/notificatie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ type, aanvraagId }),
    })
  } catch {
    // fire-and-forget: fouten worden bewust geslikt
  }
}
