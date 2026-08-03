import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getPubliekeVertalingen } from '../lib/aanvragen'
import { PAGINA_GROOTTE } from '../lib/woorden'
import Laden from '../components/Laden'

export default function Vertalingen() {
  const { dialect } = useDialect()
  const [pagina, setPagina] = useState(0)
  const [vertalingen, setVertalingen] = useState(null)
  const [totaal, setTotaal] = useState(0)

  // Haal vertaalde aanvragen op voor de huidge pagina.
  useEffect(() => {
    let actief = true
    const ophalen = async () => {
      const { data, count } = await getPubliekeVertalingen(dialect.id, pagina)
      if (!actief) return
      setVertalingen(data ?? [])
      setTotaal(count ?? 0)
    }
    ophalen()
    return () => {
      actief = false
    }
  }, [dialect.id, pagina])

  const laatstePagina = Math.max(0, Math.ceil(totaal / PAGINA_GROOTTE) - 1)

  return (
    <div>
      <h1 className="text-2xl font-bold">{dialect.name} vertalingen</h1>
      {!vertalingen ? (
        <Laden />
      ) : vertalingen.length === 0 ? (
        <div className="mt-4">
          <p className="text-gray-500">Nog geen vertalingen.</p>
          <Link to={`/${dialect.slug}/vertalen`} className="mt-2 text-blue-600 hover:underline">
            Zelf iets laten vertalen →
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-4 divide-y">
            {vertalingen.map((v) => (
              <li key={v.id} className="p-4">
                <div className="flex flex-col gap-2">
                  <div className="font-semibold text-gray-800">{v.source_text}</div>
                  <div className="text-gray-600">{v.translated_text}</div>
                  <div className="text-sm text-gray-400">
                    {new Date(v.translated_at).toLocaleDateString('nl-NL')}
                  </div>
                </div>
              </li>
            ))}
          </ul>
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
          <div className="mt-6">
            <Link to={`/${dialect.slug}/vertalen`} className="text-blue-600 hover:underline">
              Zelf iets laten vertalen →
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
