import { useEffect, useState } from 'react'
import { AuthContext } from './useAuth'
import { supabase } from '../lib/supabase'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [laden, setLaden] = useState(true)

  useEffect(() => {
    let actief = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!actief) return
      setSession(session)
      setUser(session?.user ?? null)
      setLaden(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
    })

    return () => {
      actief = false
      subscription.unsubscribe()
    }
  }, [])

  async function uitloggen() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ user, session, laden, uitloggen }}>
      {children}
    </AuthContext.Provider>
  )
}
