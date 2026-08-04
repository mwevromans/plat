import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActieveDialecten } from '../lib/dialecten'
import { getWoordAantallen } from '../lib/woorden'
import MaasLijn from '../components/ui/MaasLijn'
import Laden from '../components/Laden'

/** #C8B79A (dashed-kaart rand) staat niet in de design-tokens — arbitrary value. */
const AANVRAAG_RAND = 'border-[#C8B79A]'

export default function Home() {
  const [dialecten, setDialecten] = useState(null)
  const [aantallen, setAantallen] = useState({})

  useEffect(() => {
    getActieveDialecten().then(({ data }) => {
      const gevonden = data ?? []
      setDialecten(gevonden)
      getWoordAantallen(gevonden.map((d) => d.id)).then(({ data: aantallenData }) => {
        setAantallen(aantallenData ?? {})
      })
    })
  }, [])

  if (!dialecten) return <Laden />

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-display-l font-semibold tracking-tight">Kies je dialect</h1>
      <p className="text-[17px] text-inkt-mild">Elk dialect is een eigen editie, met eigen kenners.</p>
      {dialecten.map((d) => (
        <Link
          key={d.id}
          to={`/${d.slug}/woordenboek`}
          className="flex flex-col gap-1.5 rounded-kaart bg-maasgroen p-6 text-perkament"
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display text-woord font-semibold">{d.name}</span>
            <span className="whitespace-nowrap text-[13px] font-semibold text-maasgroen-mist">
              {aantallen[d.id] ?? 0} woorden
            </span>
          </div>
          {d.region && <div className="text-[15px] text-maasgroen-mist">{d.region}</div>}
          <MaasLijn className="mt-1 h-2.5 w-24 text-klei-licht" />
        </Link>
      ))}
      <Link
        to="/dialect-aanvragen"
        className={`flex flex-col gap-1.5 rounded-kaart border-[1.5px] border-dashed p-6 hover:border-klei ${AANVRAAG_RAND}`}
      >
        <span className="font-display text-xl font-semibold text-klei-tekst">Staat jouw dialect er niet bij?</span>
        <span className="text-[15px] text-inkt-mild">
          Vraag het aan — bij goedkeuring word jij de eerste beheerder.
        </span>
      </Link>
    </div>
  )
}
