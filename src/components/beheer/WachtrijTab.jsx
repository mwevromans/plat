import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import { useDialect } from '../../context/useDialect'
import { getWachtrij, vertaalAanvraag, wijsAanvraagAf } from '../../lib/beheer'
import { stuurNotificatie } from '../../lib/notificaties'
import { vraagAiConcept } from '../../lib/ai'
import Knop from '../ui/Knop'
import Toggle from '../ui/Toggle'
import StatusBadge from '../ui/StatusBadge'
import AfwijsModal from '../ui/AfwijsModal'
import Laden from '../Laden'

/**
 * Wachtrij-tab: openstaande vertaalaanvragen vertalen of afwijzen.
 * Master-detail: links een kaartenlijst (mobiel: erboven), rechts (mobiel:
 * eronder) het detailpaneel van de geselecteerde aanvraag. De selectie is
 * pure UI-state — de lib-aanroepen en de state-per-aanvraag (concept,
 * ai-info, fouten, bezig) werken exact zoals in de vorige, niet-master-detail
 * versie.
 *
 * @param {{ dialectId: string, onAantalChange?: (aantal: number) => void }} props
 *   `onAantalChange` is optioneel — Beheer.jsx gebruikt 'm voor de teller-badge
 *   op het "Wachtrij"-item in de sidebar.
 */
export default function WachtrijTab({ dialectId, onAantalChange }) {
  const { user } = useAuth()
  const { dialect } = useDialect()
  const [aanvragen, setAanvragen] = useState(null)
  const [geselecteerdId, setGeselecteerdId] = useState(null)
  const [concepten, setConcepten] = useState({}) // aanvraag-id -> { tekst, leermateriaal }
  const [aiInfo, setAiInfo] = useState({}) // aanvraag-id -> { draft, model, kostenUsd }
  const [verworpen, setVerworpen] = useState({}) // aanvraag-id -> AI-voorstelkader verborgen
  const [fouten, setFouten] = useState({})
  const [bezig, setBezig] = useState(null)
  const [afTeWijzen, setAfTeWijzen] = useState(null)
  const [aiBezig, setAiBezig] = useState(null)

  const laadWachtrij = async () => {
    const { data } = await getWachtrij(dialectId)
    setAanvragen(data ?? [])
    onAantalChange?.((data ?? []).length)
  }

  useEffect(() => {
    let actief = true
    getWachtrij(dialectId).then(({ data }) => {
      if (!actief) return
      setAanvragen(data ?? [])
      onAantalChange?.((data ?? []).length)
    })
    return () => {
      actief = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setAiInfo((info) => ({ ...info, [aanvraag.id]: { draft, model, kostenUsd } }))
    setVerworpen((v) => ({ ...v, [aanvraag.id]: false }))
  }

  function overnemen(aanvraag) {
    const info = aiInfo[aanvraag.id]
    if (!info) return
    zetConcept(aanvraag.id, { tekst: info.draft, leermateriaal: false })
  }

  function verwerpen(id) {
    setVerworpen((v) => ({ ...v, [id]: true }))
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

  async function afwijzen(aanvraag, reden) {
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
    return <p className="mt-4 text-inkt-mild">Geen openstaande aanvragen.</p>
  }

  // Val terug op de eerste aanvraag als er nog niets gekozen is, of als de
  // geselecteerde aanvraag zojuist is afgehandeld en dus uit de lijst viel.
  const geselecteerd = aanvragen.find((a) => a.id === geselecteerdId) ?? aanvragen[0]
  const concept = conceptVoor(geselecteerd.id)
  const infoGeselecteerd = aiInfo[geselecteerd.id]

  return (
    <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-start md:gap-0">
      <div className="flex flex-col gap-3 md:w-[380px] md:shrink-0 md:border-r md:border-zand-rand md:pr-5">
        <ul className="flex flex-col gap-2.5">
          {aanvragen.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setGeselecteerdId(a.id)}
                className={`w-full rounded-kaart border-[1.5px] bg-white p-4 text-left transition-colors ${
                  a.id === geselecteerd.id ? 'border-maasgroen' : 'border-zand-rand hover:border-klei'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[15px] leading-snug text-inkt-zacht">
                    “<span>{a.source_text}</span>”
                  </p>
                  <StatusBadge status="pending" />
                </div>
                <p className="mt-2 text-[13px] text-steen">{new Date(a.created_at).toLocaleDateString('nl-NL')}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-6 md:min-w-0 md:flex-1 md:pl-6">
        <div>
          <p className="text-[13px] font-semibold tracking-[0.12em] text-steen uppercase">
            Aanvraag · {new Date(geselecteerd.created_at).toLocaleDateString('nl-NL')} ·{' '}
            {geselecteerd.is_public ? 'openbaar' : 'niet openbaar'}
          </p>
          <p className="mt-2 font-display text-[28px] font-semibold tracking-tight text-inkt md:text-[32px]">
            “<span>{geselecteerd.source_text}</span>”
          </p>
          {geselecteerd.context_note && (
            <p className="mt-2 text-[16px] text-inkt-mild">
              Context: <em>{geselecteerd.context_note}</em>
            </p>
          )}
        </div>

        {infoGeselecteerd && !verworpen[geselecteerd.id] && (
          <div className="rounded-kaart border-[1.5px] border-concept-rand bg-concept-zacht p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-semibold tracking-[0.12em] text-concept-tekst uppercase">
                AI-voorstel · niet zichtbaar voor de aanvrager
              </p>
              <p className="text-sm text-concept-tekst">
                {infoGeselecteerd.model}
                {infoGeselecteerd.kostenUsd != null ? `, ±$${infoGeselecteerd.kostenUsd}` : ''}
              </p>
            </div>
            <p className="mt-3 font-display text-[26px] font-semibold text-inkt">{infoGeselecteerd.draft}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => overnemen(geselecteerd)}
                className="min-h-[48px] cursor-pointer rounded-full bg-concept px-5 text-[15px] font-semibold text-white"
              >
                Overnemen in antwoord
              </button>
              <button
                type="button"
                onClick={() => verwerpen(geselecteerd.id)}
                className="min-h-[48px] cursor-pointer rounded-full border-[1.5px] border-concept-rand px-5 text-[15px] font-semibold text-concept-tekst"
              >
                Verwerpen
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="wachtrij-antwoord" className="text-[15px] font-semibold text-inkt-zacht">
            Jouw vertaling
          </label>
          <textarea
            id="wachtrij-antwoord"
            value={concept.tekst}
            onChange={(e) => zetConcept(geselecteerd.id, { tekst: e.target.value })}
            placeholder="Vertaling"
            rows={3}
            className="w-full rounded-veld border-[1.5px] border-maasgroen bg-white p-5 font-display text-[34px] leading-tight text-inkt"
          />
          {dialect.ai_enabled && (
            <Knop
              type="button"
              variant="secundair"
              disabled={aiBezig === geselecteerd.id || bezig === geselecteerd.id}
              onClick={() => aiConcept(geselecteerd)}
              className="self-start"
            >
              {aiBezig === geselecteerd.id ? 'Bezig…' : 'AI-concept'}
            </Knop>
          )}
        </div>

        <label htmlFor="wachtrij-leermateriaal" className="flex items-center gap-3.5 rounded-2xl bg-zand p-4">
          <Toggle
            id="wachtrij-leermateriaal"
            checked={concept.leermateriaal}
            onChange={(volgende) => zetConcept(geselecteerd.id, { leermateriaal: volgende })}
            label="Gebruiken als leermateriaal"
          />
          <span className="text-[16px] text-inkt-zacht">Gebruiken als leermateriaal</span>
        </label>

        <div className="flex flex-wrap items-center gap-3 border-t border-zand-rand pt-5">
          <Knop disabled={bezig === geselecteerd.id || aiBezig === geselecteerd.id} onClick={() => vertalen(geselecteerd)}>
            Antwoord versturen
          </Knop>
          <Knop
            variant="secundair"
            disabled={bezig === geselecteerd.id || aiBezig === geselecteerd.id}
            onClick={() => setAfTeWijzen(geselecteerd)}
          >
            Afwijzen
          </Knop>
        </div>
        {fouten[geselecteerd.id] && <p className="text-sm text-afgewezen-tekst">{fouten[geselecteerd.id]}</p>}
      </div>

      {afTeWijzen && (
        <AfwijsModal
          onSluit={() => setAfTeWijzen(null)}
          onBevestig={(reden) => {
            const aanvraag = afTeWijzen
            setAfTeWijzen(null)
            afwijzen(aanvraag, reden)
          }}
        />
      )}
    </div>
  )
}
