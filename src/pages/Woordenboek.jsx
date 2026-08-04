import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getWoorden, getWoordenMetLetter, zoekWoorden, PAGINA_GROOTTE } from '../lib/woorden'
import MaasLijn from '../components/ui/MaasLijn'
import Knop from '../components/ui/Knop'
import Laden from '../components/Laden'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** #C8B79A ("Nog neet gevonge") staat niet in de design-tokens — arbitrary value. */
const EMPTY_TITEL = 'text-[#C8B79A]'

export default function Woordenboek() {
  const { dialect } = useDialect()
  const [zoekterm, setZoekterm] = useState('')
  const [letter, setLetter] = useState(null) // null = "Alle" (bestaand getWoorden-gedrag)
  const [pagina, setPagina] = useState(0)
  const [woorden, setWoorden] = useState(null)
  const [totaal, setTotaal] = useState(null) // null = onbekend (tijdens zoeken)

  // Zoeken (debounced), letterfilter of bladeren — zoekterm wint boven letterfilter.
  useEffect(() => {
    let actief = true
    const timer = setTimeout(async () => {
      if (zoekterm.trim()) {
        const { data } = await zoekWoorden(dialect.id, zoekterm.trim())
        if (!actief) return
        setWoorden(data ?? [])
        setTotaal(null)
      } else if (letter) {
        const { data, count } = await getWoordenMetLetter(dialect.id, letter, pagina)
        if (!actief) return
        setWoorden(data ?? [])
        setTotaal(count ?? 0)
      } else {
        const { data, count } = await getWoorden(dialect.id, pagina)
        if (!actief) return
        setWoorden(data ?? [])
        setTotaal(count ?? 0)
      }
    }, 250)
    return () => {
      actief = false
      clearTimeout(timer)
    }
  }, [dialect.id, zoekterm, letter, pagina])

  const zoekActief = Boolean(zoekterm.trim())
  const laatstePagina = Math.max(0, Math.ceil((totaal ?? 0) / PAGINA_GROOTTE) - 1)
  const countLabel = zoekActief
    ? `${woorden?.length ?? 0} woorden gevonden`
    : `${woorden?.length ?? 0} van ${totaal ?? 0} woorden`

  const kiesLetter = (l) => {
    setLetter(l)
    setZoekterm('')
    setPagina(0)
  }

  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[19px] text-inkt-mild">Wat wilde geej wete?</h1>

      <div className="mt-3.5 flex items-center gap-3 rounded-[16px] border-[1.5px] border-veld-rand bg-white px-[18px] py-3.5 shadow-sm">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="flex-none text-steen">
          <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="13" y1="13" x2="18" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={zoekterm}
          onChange={(e) => {
            const volgende = e.target.value
            setZoekterm(volgende)
            setPagina(0)
            if (volgende.trim()) setLetter(null)
          }}
          placeholder="Zoek een woord…"
          className="w-full border-none bg-transparent text-lg text-inkt placeholder:text-steen"
        />
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          onClick={() => kiesLetter(null)}
          aria-pressed={!letter}
          className={`flex min-h-11 min-w-11 flex-none items-center justify-center rounded-xl border-[1.5px] px-3 text-base font-semibold ${
            !letter ? 'border-maasgroen bg-maasgroen text-perkament' : 'border-veld-rand bg-white text-inkt-mild hover:border-klei'
          }`}
        >
          Alle
        </button>
        {LETTERS.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => kiesLetter(l)}
            aria-pressed={letter === l}
            className={`flex min-h-11 min-w-11 flex-none items-center justify-center rounded-xl border-[1.5px] text-base font-semibold ${
              letter === l ? 'border-maasgroen bg-maasgroen text-perkament' : 'border-veld-rand bg-white text-inkt-mild hover:border-klei'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="mt-6 mb-2.5 flex items-center gap-3">
        <span className="whitespace-nowrap text-[13px] font-semibold tracking-[0.1em] text-steen uppercase">
          {countLabel}
        </span>
        <div className="h-px flex-1 bg-zand-rand" />
      </div>

      {!woorden ? (
        <Laden />
      ) : woorden.length === 0 ? (
        <div className="flex flex-col items-center gap-3.5 py-10 text-center">
          <p className={`font-display text-display-l font-semibold ${EMPTY_TITEL}`}>Nog neet gevonge</p>
          <p className="max-w-[26ch] text-[17px] text-inkt-mild">
            Dit woord staat er nog niet in. Vraag het aan — een kenner van het {dialect.name} kijkt ernaar.
          </p>
          <Knop as="Link" to={`/${dialect.slug}/vertalen`}>Vraag vertaling aan</Knop>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {woorden.map((w) => (
            <li key={w.id}>
              <Link
                to={`/${dialect.slug}/woord/${w.slug}`}
                className="flex flex-col gap-1.5 rounded-kaart border border-zand-rand bg-white p-5 shadow-sm hover:border-klei"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-woord tracking-tight text-inkt">{w.dialect_word}</span>
                  {w.part_of_speech && <span className="text-sm text-steen italic">{w.part_of_speech}</span>}
                </div>
                <MaasLijn className="h-2 w-[82px] text-klei" />
                <p className="text-[17px] text-inkt-mild">{w.dutch_meaning}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!zoekActief && totaal > PAGINA_GROOTTE && (
        <div className="mt-4 flex items-center justify-between">
          <Knop variant="secundair" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
            Vorige
          </Knop>
          <span className="text-sm text-steen">
            Pagina {pagina + 1} van {laatstePagina + 1}
          </span>
          <Knop variant="secundair" disabled={pagina >= laatstePagina} onClick={() => setPagina(pagina + 1)}>
            Volgende
          </Knop>
        </div>
      )}
    </div>
  )
}
