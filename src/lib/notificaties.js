/** Fire-and-forget notificatie naar de serverless function; fouten worden bewust geslikt (B2.2/B2.5). */
export function stuurNotificatie(type, aanvraagId) {
  return fetch('/api/notificatie', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, aanvraagId }),
  }).catch(() => {})
}
