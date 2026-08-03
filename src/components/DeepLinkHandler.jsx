import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { isNative, AUTH_CALLBACK_HOST } from '../lib/native'

// Vangt magic-link deep links op in de native schil en zet de sessie op.
// Rendert niets en is een no-op in de browser (web-gedrag blijft ongewijzigd:
// daar handelt supabase-js de URL af).
export default function DeepLinkHandler() {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isNative) return
    let listener
    let actief = true

    ;(async () => {
      const { App } = await import('@capacitor/app')
      const handle = await App.addListener('appUrlOpen', ({ url }) =>
        verwerkDeepLink(url, navigate),
      )
      if (actief) listener = handle
      else handle.remove()
    })()

    return () => {
      actief = false
      listener?.remove?.()
    }
  }, [navigate])

  return null
}

// Handelt een binnenkomend deep link af. Verwacht het formaat
// nl.vroompies.plat://login-callback?next=/<pad>&code=<code>.
async function verwerkDeepLink(url, navigate) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return
  }

  // Alleen onze auth-callback verwerken; andere deep links negeren.
  if (parsed.host !== AUTH_CALLBACK_HOST) return

  const rawNext = parsed.searchParams.get('next') || '/'
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/'
  const code = parsed.searchParams.get('code')
  if (!code) return

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    navigate('/inloggen', { replace: true })
    return
  }

  navigate(next, { replace: true })
}
