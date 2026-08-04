import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'
import { maakAanvraag } from '../lib/aanvragen'
import { stuurNotificatie } from '../lib/notificaties'
import Laden from '../components/Laden'
import MaasLijn from '../components/ui/MaasLijn'
import Knop from '../components/ui/Knop'
import Toggle from '../components/ui/Toggle'
import { veldKlasse } from '../components/ui/Veld'

const PUBLIEK_LABEL = 'Mag in de publieke vertaalgeschiedenis'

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
      <div className="rounded-kaart border border-zand-rand bg-white p-6 shadow-sm">
        <h1 className="font-display text-display-l font-semibold tracking-tight">Laat iets vertalen</h1>
        <p className="mt-2 text-inkt-mild">Log in om een vertaalaanvraag in te sturen.</p>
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
        <h1 className="font-display text-[42px] font-semibold leading-tight text-maasgroen">’t Is onderweg</h1>
        <MaasLijn className="h-4 w-[170px] text-klei" />
        <p className="max-w-[28ch] text-lg text-inkt-mild">
          Je aanvraag staat in de wachtrij. Je krijgt bericht zodra hij vertaald is.
        </p>
        <Knop as="Link" to="/mijn-aanvragen" className="mt-1.5">
          Bekijk mijn aanvragen
        </Knop>
      </div>
    )
  }

  return (
    <form onSubmit={versturen} className="flex flex-col gap-4">
      <h1 className="font-display text-display-l font-semibold tracking-tight">
        Laat iets vertalen naar het {dialect.name}
      </h1>
      <div className="flex flex-col gap-2">
        <label htmlFor="sourceText" className="text-[15px] font-semibold text-inkt-zacht">
          Tekst
        </label>
        <textarea
          id="sourceText"
          required
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="Welke tekst wil je vertaald hebben?"
          rows={4}
          className={veldKlasse({ className: 'resize-none' })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="contextNote" className="text-[15px] font-semibold text-inkt-zacht">
          Context <span className="font-normal text-steen">— optioneel</span>
        </label>
        <textarea
          id="contextNote"
          value={contextNote}
          onChange={(e) => setContextNote(e.target.value)}
          placeholder="Tegen wie zeg je het? Waarvoor?"
          rows={2}
          className={veldKlasse({ className: 'resize-none' })}
        />
      </div>
      <div className="flex items-center gap-3.5 rounded-2xl bg-zand px-4 py-3.5">
        <Toggle id="isPublicToggle" checked={isPublic} onChange={setIsPublic} label={PUBLIEK_LABEL} />
        {/* label[for] activeert de gekoppelde button zonder een eigen tabstop toe te voegen. */}
        <label htmlFor="isPublicToggle" className="cursor-pointer text-base text-inkt-zacht">
          {PUBLIEK_LABEL}
        </label>
      </div>
      <Knop type="submit" groot disabled={status === 'bezig'}>
        {status === 'bezig' ? 'Versturen…' : 'Versturen'}
      </Knop>
      {status === 'fout' && <p className="text-afgewezen-tekst">Versturen mislukt, probeer het opnieuw.</p>}
    </form>
  )
}
