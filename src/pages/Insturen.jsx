import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'
import { maakInzending } from '../lib/beheer'
import Laden from '../components/Laden'

export default function Insturen() {
  const { user, laden } = useAuth()
  const { dialect } = useDialect()
  const [woord, setWoord] = useState('')
  const [betekenis, setBetekenis] = useState('')
  const [toelichting, setToelichting] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'bezig' | 'verstuurd' | 'fout'

  async function versturen(e) {
    e.preventDefault()
    if (!woord.trim()) return
    setStatus('bezig')
    const { error } = await maakInzending({
      dialectId: dialect.id,
      submittedBy: user.id,
      originalWord: woord.trim(),
      dutchMeaning: betekenis.trim() || null,
      contextNote: toelichting.trim() || null,
    })
    setStatus(error ? 'fout' : 'verstuurd')
  }

  if (laden) return <Laden />

  if (!user) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Stuur een woord in</h1>
        <p className="mt-2">Log in om een dialectwoord in te sturen.</p>
        <Link to="/inloggen" className="mt-4 inline-block underline">Inloggen</Link>
      </div>
    )
  }

  if (status === 'verstuurd') {
    return (
      <div>
        <h1 className="text-2xl font-bold">Bedankt!</h1>
        <p className="mt-2">Je inzending is ontvangen en wordt beoordeeld door een beheerder.</p>
        <Link to={`/${dialect.slug}/woordenboek`} className="mt-4 inline-block underline">Terug naar het woordenboek</Link>
      </div>
    )
  }

  return (
    <form onSubmit={versturen}>
      <h1 className="text-2xl font-bold">Stuur een woord in voor het {dialect.name}</h1>
      <input
        required
        value={woord}
        onChange={(e) => setWoord(e.target.value)}
        placeholder="Woord"
        className="mt-4 w-full rounded border p-2"
      />
      <input
        value={betekenis}
        onChange={(e) => setBetekenis(e.target.value)}
        placeholder="Nederlandse betekenis (optioneel)"
        className="mt-3 w-full rounded border p-2"
      />
      <textarea
        value={toelichting}
        onChange={(e) => setToelichting(e.target.value)}
        placeholder="Toelichting (optioneel)"
        rows={2}
        className="mt-3 w-full rounded border p-2"
      />
      <button
        type="submit"
        disabled={status === 'bezig'}
        className="mt-4 rounded bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
      >
        {status === 'bezig' ? 'Versturen…' : 'Versturen'}
      </button>
      {status === 'fout' && <p className="mt-2 text-red-700">Versturen mislukt, probeer het opnieuw.</p>}
    </form>
  )
}
