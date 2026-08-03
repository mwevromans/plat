import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { normaliseerEmail } from '../lib/email'
import { authRedirect } from '../lib/native'

export default function Inloggen() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'bezig' | 'verstuurd' | 'fout'

  async function verstuurLink(e) {
    e.preventDefault()
    setStatus('bezig')
    const { error } = await supabase.auth.signInWithOtp({
      email: normaliseerEmail(email),
      options: { emailRedirectTo: authRedirect() },
    })
    setStatus(error ? 'fout' : 'verstuurd')
  }

  if (status === 'verstuurd') {
    return (
      <div className="mx-auto max-w-md p-4">
        <h1 className="text-xl font-bold">Kijk in je mail</h1>
        <p className="mt-2">We hebben een inloglink gestuurd naar {normaliseerEmail(email)}.</p>
      </div>
    )
  }

  return (
    <form onSubmit={verstuurLink} className="mx-auto max-w-md p-4">
      <h1 className="text-xl font-bold">Inloggen</h1>
      <p className="mt-2 text-sm">Je krijgt een inloglink per e-mail — geen wachtwoord nodig.</p>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="jouw@email.nl"
        className="mt-4 w-full rounded border p-2"
      />
      <button
        type="submit"
        disabled={status === 'bezig'}
        className="mt-3 w-full rounded bg-emerald-700 p-2 font-semibold text-white disabled:opacity-50"
      >
        {status === 'bezig' ? 'Versturen…' : 'Stuur inloglink'}
      </button>
      {status === 'fout' && <p className="mt-2 text-red-700">Versturen mislukt, probeer het opnieuw.</p>}
    </form>
  )
}
