import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getWoordBySlug } from '../lib/woorden'
import MaasLijn from '../components/ui/MaasLijn'
import Knop from '../components/ui/Knop'
import Laden from '../components/Laden'

export default function Woord() {
  const { dialect } = useDialect()
  const { woordSlug } = useParams()
  const [woord, setWoord] = useState(undefined) // undefined = laden, null = niet gevonden

  useEffect(() => {
    let actief = true
    getWoordBySlug(dialect.id, woordSlug).then(({ data }) => {
      if (!actief) return
      setWoord(data ?? null)
    })
    return () => { actief = false }
  }, [dialect.id, woordSlug])

  if (woord === undefined) return <Laden />
  if (woord === null) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-inkt-mild">Dit woord bestaat niet (meer).</p>
        <Link to={`/${dialect.slug}/woordenboek`} className="font-semibold text-maasgroen">
          ← Woordenboek
        </Link>
      </div>
    )
  }

  return (
    <article className="flex flex-col gap-6">
      <div className="-mx-4 -mt-4 flex flex-col gap-2 bg-maasgroen px-5 pt-5 pb-8 text-perkament">
        <Link
          to={`/${dialect.slug}/woordenboek`}
          className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-maasgroen-mist"
        >
          ← Woordenboek
        </Link>
        <h1 className="font-display text-display-xl font-semibold">{woord.dialect_word}</h1>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="mt-1 inline-flex items-center gap-2 self-start text-sm font-medium text-perkament opacity-[.42]"
        >
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
            <circle cx="13" cy="13" r="12" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.5 8.5 L18 13 L10.5 17.5 Z" fill="currentColor" />
          </svg>
          binnenkort
        </button>
        <MaasLijn className="mt-3 h-4 w-full text-klei-licht" />
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <p className="mb-2 text-[13px] font-semibold tracking-[0.1em] text-steen uppercase">
            Nederlands{woord.part_of_speech ? ` · ${woord.part_of_speech}` : ''}
          </p>
          <p className="text-[21px] text-inkt">{woord.dutch_meaning}</p>
        </div>

        {woord.example_sentence && (
          <div className="rounded-kaart bg-zand p-[22px]">
            <p className="mb-2.5 text-[13px] font-semibold tracking-[0.1em] text-steen uppercase">
              Zoë zeggen ze &apos;t
            </p>
            <p className="font-display text-[24px] leading-snug text-inkt italic">
              &ldquo;{woord.example_sentence}&rdquo;
            </p>
          </div>
        )}

        {woord.etymology && (
          <section className="flex flex-col gap-2 border-t border-zand-rand pt-5">
            <h2 className="text-[13px] font-semibold tracking-[0.1em] text-steen uppercase">Herkomst</h2>
            <p className="text-[17px] text-inkt-mild">{woord.etymology}</p>
          </section>
        )}

        <div className="flex flex-col gap-3 border-t border-zand-rand pt-5">
          <p className="text-[16px] text-inkt-mild">Ken je een andere betekenis of uitspraak?</p>
          <Knop as="Link" to={`/${dialect.slug}/insturen`} variant="secundair" className="self-start">
            Aanvulling insturen
          </Knop>
        </div>
      </div>
    </article>
  )
}
