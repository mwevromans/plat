import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getWoorden, zoekWoorden, PAGINA_GROOTTE } from '../lib/woorden'
import Laden from '../components/Laden'

export default function Woordenboek() {
  const { dialect } = useDialect()
  const [zoekterm, setZoekterm] = useState('')
  const [pagina, setPagina] = useState(0)
  const [woorden, setWoorden] = useState(null)
  const [totaal, setTotaal] = useState(0)

  // Zoeken (debounced) of bladeren, afhankelijk van of er een zoekterm staat.
  useEffect(() => {
    let actief = true
    const timer = setTimeout(async () => {
      if (zoekterm.trim()) {
        const { data } = await zoekWoorden(dialect.id, zoekterm.trim())
        if (!actief) return
        setWoorden(data ?? [])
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
  }, [dialect.id, zoekterm, pagina])

  const laatstePagina = Math.max(0, Math.ceil(totaal / PAGINA_GROOTTE) - 1)

  return (
    <div>
      <h1 className="text-2xl font-bold">{dialect.name} woordenboek</h1>
      <input
        type="search"
        value={zoekterm}
        onChange={(e) => { setZoekterm(e.target.value); setPagina(0) }}
        placeholder="Zoek een woord of betekenis…"
        className="mt-4 w-full rounded border p-2"
      />
      {!woorden ? (
        <Laden />
      ) : woorden.length === 0 ? (
        <p className="mt-4 text-gray-500">Geen woorden gevonden.</p>
      ) : (
        <ul className="mt-4 divide-y">
          {woorden.map((w) => (
            <li key={w.id}>
              <Link to={`/${dialect.slug}/woord/${w.slug}`} className="block p-2 hover:bg-gray-50">
                <span className="font-semibold">{w.dialect_word}</span>
                <span className="ml-2 text-gray-600">{w.dutch_meaning}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!zoekterm.trim() && totaal > PAGINA_GROOTTE && (
        <div className="mt-4 flex items-center justify-between">
          <button
            disabled={pagina === 0}
            onClick={() => setPagina(pagina - 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Vorige
          </button>
          <span className="text-sm text-gray-500">
            Pagina {pagina + 1} van {laatstePagina + 1}
          </span>
          <button
            disabled={pagina >= laatstePagina}
            onClick={() => setPagina(pagina + 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Volgende
          </button>
        </div>
      )}
    </div>
  )
}
