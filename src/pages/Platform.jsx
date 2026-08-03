import { useEffect, useState } from 'react'
import PlatformGuard from '../components/PlatformGuard'
import { getDialectAanvragen, getAlleDialecten, keurDialectAanvraagGoed, wijsDialectAanvraagAf } from '../lib/platform'
import Laden from '../components/Laden'

/** Platform-beheerscherm: dialect-aanvragen beoordelen en overzicht van alle dialecten. */
export default function Platform() {
  const [aanvragen, setAanvragen] = useState(null)
  const [dialecten, setDialecten] = useState(null)
  const [fouten, setFouten] = useState({})
  const [bezig, setBezig] = useState(null)

  const laadAanvragen = async () => {
    const { data } = await getDialectAanvragen()
    setAanvragen(data ?? [])
  }

  const laadDialecten = async () => {
    const { data } = await getAlleDialecten()
    setDialecten(data ?? [])
  }

  useEffect(() => {
    let actief = true
    getDialectAanvragen().then(({ data }) => {
      if (actief) setAanvragen(data ?? [])
    })
    getAlleDialecten().then(({ data }) => {
      if (actief) setDialecten(data ?? [])
    })
    return () => {
      actief = false
    }
  }, [])

  async function goedkeuren(aanvraag) {
    setBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { error } = await keurDialectAanvraagGoed(aanvraag)
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [aanvraag.id]: error.message ?? 'Goedkeuren mislukt.' }))
      return
    }
    await Promise.all([laadAanvragen(), laadDialecten()])
  }

  async function afwijzen(aanvraag) {
    const reden = window.prompt('Reden voor afwijzing?')
    if (reden === null) return
    setBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { error } = await wijsDialectAanvraagAf(aanvraag.id, reden)
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [aanvraag.id]: 'Afwijzen mislukt (is de aanvraag al afgehandeld?).' }))
      return
    }
    await laadAanvragen()
  }

  return (
    <PlatformGuard>
      <div>
        <h1 className="text-2xl font-bold">Platform</h1>

        <h2 className="mt-6 text-lg font-semibold">Dialect-aanvragen</h2>
        <div className="mt-2 rounded bg-blue-50 p-3 text-sm text-gray-700">
          <p>Bij goedkeuren wordt de aanvrager automatisch beheerder van het nieuwe dialect.</p>
        </div>
        {!aanvragen ? (
          <Laden />
        ) : aanvragen.length === 0 ? (
          <p className="mt-2 text-gray-500">Geen openstaande dialect-aanvragen.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {aanvragen.map((a) => (
              <li key={a.id} className="rounded border p-3">
                <div className="flex items-center justify-between gap-2 text-sm text-gray-500">
                  <span>{new Date(a.created_at).toLocaleDateString('nl-NL')}</span>
                </div>
                <p className="mt-1 font-semibold">{a.name}</p>
                {a.region && <p className="mt-1 text-sm text-gray-600">Regio: {a.region}</p>}
                <p className="mt-1 text-sm text-gray-600">Motivatie: {a.motivation}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    disabled={bezig === a.id}
                    onClick={() => goedkeuren(a)}
                    className="rounded bg-emerald-700 px-3 py-1 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Goedkeuren
                  </button>
                  <button
                    disabled={bezig === a.id}
                    onClick={() => afwijzen(a)}
                    className="rounded border px-3 py-1 text-sm disabled:opacity-50"
                  >
                    Afwijzen
                  </button>
                </div>
                {fouten[a.id] && <p className="mt-2 text-sm text-red-700">{fouten[a.id]}</p>}
              </li>
            ))}
          </ul>
        )}

        <h2 className="mt-8 text-lg font-semibold">Dialecten</h2>
        {!dialecten ? (
          <Laden />
        ) : (
          <ul className="mt-4 space-y-2">
            {dialecten.map((d) => (
              <li key={d.id} className="rounded border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{d.name}</span>
                  <span className="text-sm text-gray-500">{d.status}</span>
                </div>
                <p className="mt-1 text-sm text-gray-500">Slug: {d.slug}</p>
                <p className="mt-1 text-sm text-gray-500">AI: {d.ai_enabled ? 'aan' : 'uit'}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PlatformGuard>
  )
}
