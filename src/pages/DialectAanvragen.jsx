import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { maakDialectAanvraag, getMijnDialectAanvragen } from '../lib/dialectAanvragen'
import StatusBadge from '../components/ui/StatusBadge'
import Knop from '../components/ui/Knop'
import { veldKlasse } from '../components/ui/Veld'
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
      <div className="rounded-kaart border border-zand-rand bg-white p-6 shadow-sm">
        <h1 className="font-display text-display-l font-semibold tracking-tight">Dialect aanvragen</h1>
        <p className="mt-2 text-inkt-mild">Log in om een nieuw dialect aan te vragen.</p>
        <Knop as="Link" to="/inloggen" className="mt-4">
          Inloggen
        </Knop>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-display-l font-semibold tracking-tight">Dialect aanvragen</h1>

      {status === 'verstuurd' ? (
        <div className="rounded-2xl bg-maasgroen-zacht p-4 text-maasgroen-donker">
          <p>Je aanvraag is verstuurd. We nemen contact op zodra je aanvraag beoordeeld is.</p>
        </div>
      ) : (
        <form onSubmit={versturen} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="dialectNaam" className="text-[15px] font-semibold text-inkt-zacht">
              Naam van het dialect
            </label>
            <input
              id="dialectNaam"
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="bijv. 'Baarlos'"
              className={veldKlasse()}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="regio" className="text-[15px] font-semibold text-inkt-zacht">
              Regio <span className="font-normal text-steen">— optioneel</span>
            </label>
            <input
              id="regio"
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="bijv. 'Baarlo, Noord-Limburg'"
              className={veldKlasse()}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="motivatie" className="text-[15px] font-semibold text-inkt-zacht">
              Motivatie
            </label>
            <textarea
              id="motivatie"
              required
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              placeholder="Waarom zou dit dialect toegevoegd moeten worden, en wil je zelf beheerder worden?"
              rows={4}
              className={veldKlasse({ className: 'resize-none' })}
            />
          </div>
          <Knop type="submit" groot disabled={status === 'bezig'}>
            {status === 'bezig' ? 'Versturen…' : 'Versturen'}
          </Knop>
          {status === 'fout' && <p className="text-afgewezen-tekst">Versturen mislukt, probeer het opnieuw.</p>}
        </form>
      )}

      <h2 className="mt-4 font-display text-xl font-semibold tracking-tight">Mijn dialect-aanvragen</h2>
      {!aanvragen ? (
        <Laden />
      ) : aanvragen.length === 0 ? (
        <p className="text-inkt-mild">Je hebt nog geen dialect-aanvragen ingestuurd.</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {aanvragen.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 rounded-kaart border border-zand-rand bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="text-lg font-semibold text-inkt-zacht">{a.name}</span>
                <StatusBadge status={a.status} />
              </div>
              {a.region && <p className="text-[15px] text-steen">{a.region}</p>}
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
