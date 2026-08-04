import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getMijnAanvragen } from '../lib/aanvragen'
import { statusLabel, statusKleur } from '../lib/status'
import Laden from '../components/Laden'

const BRONTEKST_MAX = 80

function afkappen(tekst) {
  return tekst.length > BRONTEKST_MAX ? `${tekst.slice(0, BRONTEKST_MAX)}…` : tekst
}

export default function MijnAanvragen() {
  const { user, laden } = useAuth()
  const [aanvragen, setAanvragen] = useState(null)

  useEffect(() => {
    let actief = true
    if (!user) return

    getMijnAanvragen(user.id).then(({ data }) => {
      if (!actief) return
      setAanvragen(data ?? [])
    })

    return () => { actief = false }
  }, [user])

  if (laden) return <Laden />

  if (!user) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Mijn aanvragen</h1>
        <p className="mt-2">Log in om je vertaalaanvragen te bekijken.</p>
        <Link to="/inloggen" className="mt-4 inline-block underline">Inloggen</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Mijn aanvragen</h1>
      {!aanvragen ? (
        <Laden />
      ) : aanvragen.length === 0 ? (
        <p className="mt-4 text-gray-500">Je hebt nog geen aanvragen ingestuurd.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {aanvragen.map((a) => (
            <li key={a.id} className="rounded border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-600">{a.dialects?.name ?? 'Onbekend dialect'}</span>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-semibold ${statusKleur(a.status).bg} ${statusKleur(a.status).tekst}`}
                >
                  {statusLabel(a.status)}
                </span>
              </div>
              <p className="mt-1">{afkappen(a.source_text)}</p>
              {a.status === 'translated' && (
                <p className="mt-2 rounded bg-gray-50 p-2 text-emerald-800">{a.translated_text}</p>
              )}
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
