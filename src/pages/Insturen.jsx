import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'
import { maakInzending } from '../lib/beheer'
import Laden from '../components/Laden'
import MaasLijn from '../components/ui/MaasLijn'
import Knop from '../components/ui/Knop'
import { veldKlasse } from '../components/ui/Veld'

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
      <div className="rounded-kaart border border-zand-rand bg-white p-6 shadow-sm">
        <h1 className="font-display text-display-l font-semibold tracking-tight">Stuur een woord in</h1>
        <p className="mt-2 text-inkt-mild">Log in om een dialectwoord in te sturen.</p>
        <Knop as="Link" to="/inloggen" className="mt-4">
          Inloggen
        </Knop>
      </div>
    )
  }

  if (status === 'verstuurd') {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
        {/* 42px staat niet in de display-schaal (dichtstbij: display-l 34px) — arbitrary value volgens brief. */}
        <h1 className="font-display text-[42px] font-semibold leading-tight text-maasgroen">Dank je wel!</h1>
        <MaasLijn className="h-4 w-[170px] text-klei" />
        <p className="max-w-[28ch] text-lg text-inkt-mild">
          Je inzending is ontvangen en wordt beoordeeld door een beheerder.
        </p>
        <Knop as="Link" to={`/${dialect.slug}/woordenboek`} className="mt-1.5">
          Terug naar het woordenboek
        </Knop>
      </div>
    )
  }

  return (
    <form onSubmit={versturen} className="flex flex-col gap-4">
      <h1 className="font-display text-display-l font-semibold tracking-tight">
        Stuur een woord in voor het {dialect.name}
      </h1>
      <div className="flex flex-col gap-2">
        <label htmlFor="woord" className="text-[15px] font-semibold text-inkt-zacht">
          Woord
        </label>
        <input
          id="woord"
          required
          value={woord}
          onChange={(e) => setWoord(e.target.value)}
          placeholder="bijv. 'moof'"
          className={veldKlasse({ className: 'font-display text-[22px]' })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="betekenis" className="text-[15px] font-semibold text-inkt-zacht">
          Nederlandse betekenis <span className="font-normal text-steen">— optioneel</span>
        </label>
        <input
          id="betekenis"
          value={betekenis}
          onChange={(e) => setBetekenis(e.target.value)}
          placeholder="Wat betekent het?"
          className={veldKlasse()}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="toelichting" className="text-[15px] font-semibold text-inkt-zacht">
          Toelichting <span className="font-normal text-steen">— optioneel</span>
        </label>
        <textarea
          id="toelichting"
          value={toelichting}
          onChange={(e) => setToelichting(e.target.value)}
          placeholder="Waar hoorde je het? Wie zegt het?"
          rows={2}
          className={veldKlasse({ className: 'resize-none' })}
        />
      </div>
      <Knop type="submit" groot disabled={status === 'bezig'}>
        {status === 'bezig' ? 'Versturen…' : 'Versturen'}
      </Knop>
      {status === 'fout' && <p className="text-afgewezen-tekst">Versturen mislukt, probeer het opnieuw.</p>}
    </form>
  )
}
