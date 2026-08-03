import { useEffect, useState } from 'react'
import { AuthContext } from './useAuth'
import { supabase } from '../lib/supabase'
import { getBeheerrechten } from '../lib/rechten'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [laden, setLaden] = useState(true)
  const [beheerderVan, setBeheerderVan] = useState([])
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false)

  useEffect(() => {
    let actief = true

    function laadRechten(huidigeUser) {
      if (!huidigeUser) {
        setBeheerderVan([])
        setIsPlatformAdmin(false)
        return
      }
      getBeheerrechten(huidigeUser.id).then((rechten) => {
        if (!actief) return
        setBeheerderVan(rechten.beheerderVan)
        setIsPlatformAdmin(rechten.isPlatformAdmin)
      })
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!actief) return
      setSession(session)
      const huidigeUser = session?.user ?? null
      setUser(huidigeUser)
      setLaden(false)
      laadRechten(huidigeUser)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      const huidigeUser = session?.user ?? null
      setUser(huidigeUser)
      laadRechten(huidigeUser)
    })

    return () => {
      actief = false
      subscription.unsubscribe()
    }
  }, [])

  async function uitloggen() {
    await supabase.auth.signOut()
  }

  function isBeheerderVan(dialectId) {
    return isPlatformAdmin || beheerderVan.includes(dialectId)
  }

  return (
    <AuthContext.Provider
      value={{ user, session, laden, uitloggen, beheerderVan, isPlatformAdmin, isBeheerderVan }}
    >
      {children}
    </AuthContext.Provider>
  )
}
