import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { normaliseerEmail } from '../lib/email'
import { authRedirect } from '../lib/native'
import Woordmerk from '../components/ui/Woordmerk'
import Knop from '../components/ui/Knop'
import { veldKlasse } from '../components/ui/Veld'

const RESEND_SECONDEN = 30

export default function Inloggen() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'bezig' | 'verstuurd' | 'fout'
  const [resendStatus, setResendStatus] = useState('idle') // 'idle' | 'bezig' | 'fout'
  const [secondenOver, setSecondenOver] = useState(RESEND_SECONDEN)
  // Generatie-guard: hoogt op bij "Ander e-mailadres" zodat een intussen nog lopende
  // stuurLink/opnieuwSturen-call (die al onderweg was) zijn late resultaat negeert
  // i.p.v. de UI terug te flippen naar 'verstuurd'. Zelfde geest als de
  // `actief`-guards elders in deze codebase, maar dan zonder unmount (dit is
  // dezelfde componentinstantie die van scherm wisselt).
  const generatieRef = useRef(0)

  // Telt af zodra er een link verstuurd is; blijft actief tot 0 (geen reset hier
  // nodig, dat gebeurt synchroon in de verstuur-functies zelf bij elke (nieuwe)
  // verzending).
  useEffect(() => {
    if (status !== 'verstuurd') return
    const interval = setInterval(() => {
      setSecondenOver((s) => Math.max(0, s - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [status])

  function verstuurMagicLink() {
    return supabase.auth.signInWithOtp({
      email: normaliseerEmail(email),
      options: { emailRedirectTo: authRedirect() },
    })
  }

  function anderEmailadres() {
    generatieRef.current += 1
    setStatus('idle')
    setResendStatus('idle')
  }

  async function verstuurLink(e) {
    e.preventDefault()
    setStatus('bezig')
    const generatie = generatieRef.current
    const { error } = await verstuurMagicLink()
    if (generatieRef.current !== generatie) return
    if (!error) setSecondenOver(RESEND_SECONDEN)
    setStatus(error ? 'fout' : 'verstuurd')
  }

  async function opnieuwSturen() {
    const generatie = generatieRef.current
    setResendStatus('bezig')
    const { error } = await verstuurMagicLink()
    if (generatieRef.current !== generatie) return
    if (error) {
      setResendStatus('fout')
      return
    }
    setResendStatus('idle')
    setSecondenOver(RESEND_SECONDEN)
  }

  if (status === 'verstuurd') {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center">
        <div className="flex h-[88px] w-[88px] items-center justify-center rounded-[24px] bg-zand">
          <svg width="40" height="30" viewBox="0 0 40 30" aria-hidden="true" className="text-maasgroen">
            <rect x="1" y="1" width="38" height="28" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M2 4 L20 17 L38 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        {/* 40px staat niet in de display-schaal (dichtstbij: display-l 34px) — arbitrary value volgens brief. */}
        <h1 className="font-display text-[40px] font-semibold leading-tight text-maasgroen">Kiek in dien mail</h1>
        <p className="max-w-[30ch] text-lg text-inkt-mild">
          We stuurden een link naar <strong className="text-inkt">{normaliseerEmail(email)}</strong>. Klik erop en je
          bent binnen.
        </p>
        <Knop type="button" variant="secundair" onClick={anderEmailadres} className="mt-1.5">
          Ander e-mailadres
        </Knop>
        <p className="mt-0.5 text-[15px] text-steen">
          {secondenOver > 0 ? (
            <>Niks gekregen? Over 0:{String(secondenOver).padStart(2, '0')} opnieuw sturen.</>
          ) : (
            <>
              Niks gekregen?{' '}
              <button
                type="button"
                onClick={opnieuwSturen}
                disabled={resendStatus === 'bezig'}
                className="inline-flex min-h-11 items-center px-1 font-semibold text-maasgroen underline hover:text-klei-tekst disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resendStatus === 'bezig' ? 'Bezig…' : 'Opnieuw sturen'}
              </button>
            </>
          )}
        </p>
        {resendStatus === 'fout' && (
          <p className="text-[15px] text-afgewezen-tekst">Opnieuw sturen mislukt, probeer het later nog eens.</p>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={verstuurLink} className="mx-auto flex max-w-md flex-col gap-5 px-4 py-11">
      <Woordmerk className="text-[30px]" />
      {/* 30px staat niet in de display-schaal (dichtstbij: display-l 34px) — arbitrary value volgens brief. */}
      <h1 className="font-display text-[30px] font-semibold tracking-tight">Doe mit</h1>
      <p className="text-lg text-inkt-mild">Geen wachtwoord. Vul je e-mailadres in, dan sturen we je een inloglink.</p>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-[15px] font-semibold text-inkt-zacht">
          E-mailadres
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="naam@voorbeeld.nl"
          className={veldKlasse({ groot: true })}
        />
      </div>
      <Knop type="submit" groot disabled={status === 'bezig'}>
        {status === 'bezig' ? 'Versturen…' : 'Stuur me de link'}
      </Knop>
      {status === 'fout' && <p className="text-afgewezen-tekst">Versturen mislukt, probeer het opnieuw.</p>}
    </form>
  )
}
