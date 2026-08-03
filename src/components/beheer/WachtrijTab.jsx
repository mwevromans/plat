import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import { useDialect } from '../../context/useDialect'
import { getWachtrij, vertaalAanvraag, wijsAanvraagAf } from '../../lib/beheer'
import { stuurNotificatie } from '../../lib/notificaties'
import { vraagAiConcept } from '../../lib/ai'
import Laden from '../Laden'

/** Wachtrij-tab: openstaande vertaalaanvragen vertalen of afwijzen. */
export default function WachtrijTab({ dialectId }) {
  const { user } = useAuth()
  const { dialect } = useDialect()
  const [aanvragen, setAanvragen] = useState(null)
  const [concepten, setConcepten] = useState({}) // aanvraag-id -> { tekst, leermateriaal }
  const [aiInfo, setAiInfo] = useState({}) // aanvraag-id -> { model, kostenUsd }
  const [fouten, setFouten] = useState({})
  const [bezig, setBezig] = useState(null)
  const [aiBezig, setAiBezig] = useState(null)

  const laadWachtrij = async () => {
    const { data } = await getWachtrij(dialectId)
    setAanvragen(data ?? [])
  }

  useEffect(() => {
    let actief = true
    getWachtrij(dialectId).then(({ data }) => {
      if (actief) setAanvragen(data ?? [])
    })
    return () => {
      actief = false
    }
  }, [dialectId])

  function conceptVoor(id) {
    return concepten[id] ?? { tekst: '', leermateriaal: true }
  }

  function zetConcept(id, wijziging) {
    setConcepten((c) => ({ ...c, [id]: { ...conceptVoor(id), ...wijziging } }))
  }

  async function aiConcept(aanvraag) {
    const huidige = conceptVoor(aanvraag.id).tekst
    if (huidige.trim() && !window.confirm('Bestaande vertaling overschrijven met AI-concept?')) return

    setAiBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { draft, model, kostenUsd, fout } = await vraagAiConcept(aanvraag.id)
    setAiBezig(null)
    if (fout) {
      setFouten((f) => ({ ...f, [aanvraag.id]: fout }))
      return
    }
    zetConcept(aanvraag.id, { tekst: draft, leermateriaal: false })
    setAiInfo((info) => ({ ...info, [aanvraag.id]: { model, kostenUsd } }))
  }

  async function vertalen(aanvraag) {
    const concept = conceptVoor(aanvraag.id)
    if (!concept.tekst.trim()) return
    setBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { error } = await vertaalAanvraag(aanvraag.id, {
      translatedText: concept.tekst.trim(),
      translatedBy: user.id,
      trainingEligible: concept.leermateriaal,
    })
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [aanvraag.id]: 'Vertalen mislukt (is de aanvraag al afgehandeld?).' }))
      return
    }
    stuurNotificatie('aanvraag_vertaald', aanvraag.id)
    await laadWachtrij()
  }

  async function afwijzen(aanvraag) {
    const reden = window.prompt('Reden voor afwijzing?')
    if (reden === null) return
    setBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { error } = await wijsAanvraagAf(aanvraag.id, reden)
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [aanvraag.id]: 'Afwijzen mislukt (is de aanvraag al afgehandeld?).' }))
      return
    }
    stuurNotificatie('aanvraag_afgewezen', aanvraag.id)
    await laadWachtrij()
  }

  if (!aanvragen) return <Laden />

  if (aanvragen.length === 0) {
    return <p className="mt-4 text-gray-500">Geen openstaande aanvragen.</p>
  }

  return (
    <ul className="mt-4 space-y-4">
      {aanvragen.map((a) => {
        const concept = conceptVoor(a.id)
        return (
          <li key={a.id} className="rounded border p-3">
            <div className="flex items-center justify-between gap-2 text-sm text-gray-500">
              <span>{new Date(a.created_at).toLocaleDateString('nl-NL')}</span>
              <span>{a.is_public ? 'Openbaar' : 'Niet openbaar'}</span>
            </div>
            <p className="mt-1 font-semibold">{a.source_text}</p>
            {a.context_note && <p className="mt-1 text-sm text-gray-600">Context: {a.context_note}</p>}
            <textarea
              value={concept.tekst}
              onChange={(e) => zetConcept(a.id, { tekst: e.target.value })}
              placeholder="Vertaling"
              rows={2}
              className="mt-2 w-full rounded border p-2"
            />
            {dialect.ai_enabled && (
              <button
                disabled={aiBezig === a.id || bezig === a.id}
                onClick={() => aiConcept(a)}
                className="mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
              >
                {aiBezig === a.id ? 'Bezig…' : 'AI-concept'}
              </button>
            )}
            {aiInfo[a.id] && (
              <p className="mt-1 text-sm text-gray-500">
                AI-concept ({aiInfo[a.id].model}
                {aiInfo[a.id].kostenUsd != null ? `, ±$${aiInfo[a.id].kostenUsd}` : ''}) — controleer vóór goedkeuren
              </p>
            )}
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={concept.leermateriaal}
                onChange={(e) => zetConcept(a.id, { leermateriaal: e.target.checked })}
              />
              Gebruiken als leermateriaal
            </label>
            <div className="mt-2 flex gap-2">
              <button
                disabled={bezig === a.id || aiBezig === a.id}
                onClick={() => vertalen(a)}
                className="rounded bg-emerald-700 px-3 py-1 text-sm font-semibold text-white disabled:opacity-50"
              >
                Vertalen
              </button>
              <button
                disabled={bezig === a.id || aiBezig === a.id}
                onClick={() => afwijzen(a)}
                className="rounded border px-3 py-1 text-sm disabled:opacity-50"
              >
                Afwijzen
              </button>
            </div>
            {fouten[a.id] && <p className="mt-2 text-sm text-red-700">{fouten[a.id]}</p>}
          </li>
        )
      })}
    </ul>
  )
}
