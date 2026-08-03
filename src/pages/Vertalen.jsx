import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'
import { maakAanvraag } from '../lib/aanvragen'
import { stuurNotificatie } from '../lib/notificaties'
import Laden from '../components/Laden'

export default function Vertalen() {
  const { user, laden } = useAuth()
  const { dialect } = useDialect()
  const [sourceText, setSourceText] = useState('')
  const [contextNote, setContextNote] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [status, setStatus] = useState('idle') // 'idle' | 'bezig' | 'verstuurd' | 'fout'

  async function versturen(e) {
    e.preventDefault()
    if (!sourceText.trim()) return
    setStatus('bezig')
    const { data: nieuweAanvraag, error } = await maakAanvraag({
      dialectId: dialect.id,
      requesterId: user.id,
      sourceText: sourceText.trim(),
      contextNote: contextNote.trim() || null,
      isPublic,
    })
    if (!error) stuurNotificatie('nieuwe_aanvraag', nieuweAanvraag.id)
    setStatus(error ? 'fout' : 'verstuurd')
  }

  if (laden) return <Laden />

  if (!user) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Laat iets vertalen</h1>
        <p className="mt-2">Log in om een vertaalaanvraag in te sturen.</p>
        <Link to="/inloggen" className="mt-4 inline-block underline">Inloggen</Link>
      </div>
    )
  }

  if (status === 'verstuurd') {
    return (
      <div>
        <h1 className="text-2xl font-bold">Aanvraag verstuurd</h1>
        <p className="mt-2">Je aanvraag staat in de wachtrij. Je krijgt bericht zodra hij vertaald is.</p>
        <Link to="/mijn-aanvragen" className="mt-4 inline-block underline">Bekijk mijn aanvragen</Link>
      </div>
    )
  }

  return (
    <form onSubmit={versturen}>
      <h1 className="text-2xl font-bold">Laat iets vertalen naar het {dialect.name}</h1>
      <textarea
        required
        value={sourceText}
        onChange={(e) => setSourceText(e.target.value)}
        placeholder="Welke tekst wil je vertaald hebben?"
        rows={4}
        className="mt-4 w-full rounded border p-2"
      />
      <textarea
        value={contextNote}
        onChange={(e) => setContextNote(e.target.value)}
        placeholder="Extra context (optioneel)"
        rows={2}
        className="mt-3 w-full rounded border p-2"
      />
      <label className="mt-3 flex items-center gap-2">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
        />
        Mag in de publieke historie
      </label>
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
