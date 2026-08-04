import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { maakDialectAanvraag, getMijnDialectAanvragen } from '../lib/dialectAanvragen'
import { statusLabel, statusKleur } from '../lib/status'
import Laden from '../components/Laden'

export default function DialectAanvragen() {
  const { user, laden } = useAuth()
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [motivation, setMotivation] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'bezig' | 'verstuurd' | 'fout'
  const [aanvragen, setAanvragen] = useState(null)

  useEffect(() => {
    let actief = true
    if (!user) return

    getMijnDialectAanvragen(user.id).then(({ data }) => {
      if (!actief) return
      setAanvragen(data ?? [])
    })

    return () => { actief = false }
  }, [user, status])

  async function versturen(e) {
    e.preventDefault()
    if (!name.trim() || !motivation.trim()) return
    setStatus('bezig')
    const { error } = await maakDialectAanvraag({
      requesterId: user.id,
      name: name.trim(),
      region: region.trim() || null,
      motivation: motivation.trim(),
    })
    setStatus(error ? 'fout' : 'verstuurd')
  }

  if (laden) return <Laden />

  if (!user) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Dialect aanvragen</h1>
        <p className="mt-2">Log in om een nieuw dialect aan te vragen.</p>
        <Link to="/inloggen" className="mt-4 inline-block underline">Inloggen</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Dialect aanvragen</h1>

      {status === 'verstuurd' ? (
        <div className="mt-4 rounded bg-emerald-50 p-3 text-emerald-800">
          <p>Je aanvraag is verstuurd. We nemen contact op zodra je aanvraag beoordeeld is.</p>
        </div>
      ) : (
        <form onSubmit={versturen} className="mt-4">
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Naam van het dialect"
            className="w-full rounded border p-2"
          />
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="Regio (optioneel)"
            className="mt-3 w-full rounded border p-2"
          />
          <textarea
            required
            value={motivation}
            onChange={(e) => setMotivation(e.target.value)}
            placeholder="Waarom zou dit dialect toegevoegd moeten worden, en wil je zelf beheerder worden?"
            rows={4}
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
      )}

      <h2 className="mt-8 text-lg font-semibold">Mijn dialect-aanvragen</h2>
      {!aanvragen ? (
        <Laden />
      ) : aanvragen.length === 0 ? (
        <p className="mt-2 text-gray-500">Je hebt nog geen dialect-aanvragen ingestuurd.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {aanvragen.map((a) => (
            <li key={a.id} className="rounded border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{a.name}</span>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-semibold ${statusKleur(a.status).bg} ${statusKleur(a.status).tekst}`}
                >
                  {statusLabel(a.status)}
                </span>
              </div>
              {a.region && <p className="mt-1 text-sm text-gray-500">{a.region}</p>}
              {a.status === 'rejected' && a.rejection_reason && (
                <p className="mt-2 text-sm text-red-700">Reden: {a.rejection_reason}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
