import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { getMijnAanvragen } from '../lib/aanvragen'
import StatusBadge from '../components/ui/StatusBadge'
import Knop from '../components/ui/Knop'
import Laden from '../components/Laden'

const BRONTEKST_MAX = 80

/** #F3F7F5 (vertaling-vlak) staat niet in de design-tokens — arbitrary value. */
const VERTALING_VLAK = 'bg-[#F3F7F5]'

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
      <div className="rounded-kaart border border-zand-rand bg-white p-6 shadow-sm">
        <h1 className="font-display text-display-l font-semibold tracking-tight">Mijn aanvragen</h1>
        <p className="mt-2 text-inkt-mild">Log in om je vertaalaanvragen te bekijken.</p>
        <Knop as="Link" to="/inloggen" className="mt-4">
          Inloggen
        </Knop>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-display-l font-semibold tracking-tight">Mijn aanvragen</h1>
      {!aanvragen ? (
        <Laden />
      ) : aanvragen.length === 0 ? (
        <p className="text-inkt-mild">Je hebt nog geen aanvragen ingestuurd.</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {aanvragen.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 rounded-kaart border border-zand-rand bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] font-semibold tracking-[0.1em] text-steen uppercase">
                  {a.dialects?.name ?? 'Onbekend dialect'}
                </span>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-lg text-inkt-zacht">&ldquo;{afkappen(a.source_text)}&rdquo;</p>
              {a.status === 'translated' && (
                <p className={`rounded-2xl p-3.5 font-display text-[22px] text-maasgroen ${VERTALING_VLAK}`}>
                  {a.translated_text}
                </p>
              )}
              {a.status === 'rejected' && a.rejection_reason && (
                <p className="text-[15px] text-afgewezen-tekst">Reden: {a.rejection_reason}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
