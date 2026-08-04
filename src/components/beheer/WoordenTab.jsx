import { useEffect, useState } from 'react'
import { getAlleWoorden, maakWoord, updateWoord } from '../../lib/beheer'
import { PAGINA_GROOTTE } from '../../lib/woorden'
import { statusKleur } from '../../lib/status'
import Knop from '../ui/Knop'
import { veldKlasse } from '../ui/Veld'
import Laden from '../Laden'

const LEEG_FORMULIER = { dialectWord: '', dutchMeaning: '', exampleSentence: '', partOfSpeech: '' }

const BEWERK_VELDEN = [
  { key: 'dialectWord', placeholder: 'Dialectwoord' },
  { key: 'dutchMeaning', placeholder: 'Nederlandse betekenis' },
  { key: 'exampleSentence', placeholder: 'Voorbeeldzin' },
  { key: 'partOfSpeech', placeholder: 'Woordsoort' },
]

/**
 * Woordstatus (active/deprecated) is geen aanvraagstatus, dus geen eigen entry
 * in lib/status.js. Hergebruikt wel diezelfde kleursystematiek: actief krijgt
 * exact de 'translated'-badgekleuren (groen); vervallen heeft geen bestaande
 * badge-kleur — bewuste toevoeging binnen de bestaande tokens (zand-bg,
 * steen-tekst/dot), geen nieuwe kleur.
 */
const WOORD_STATUS_KLEUR = {
  active: statusKleur('translated'),
  deprecated: { bg: 'bg-zand', tekst: 'text-steen', dot: 'bg-steen' },
}

/** Statuspil voor een woord (active/deprecated) — zelfde vorm als StatusBadge, met een eigen label. */
function WoordStatusPil({ status }) {
  const { bg, tekst, dot } = WOORD_STATUS_KLEUR[status] ?? WOORD_STATUS_KLEUR.deprecated
  return (
    <span className={`inline-flex items-center gap-[7px] rounded-full px-3 py-1.5 text-[13px] font-semibold ${bg} ${tekst}`}>
      <span className={`h-[7px] w-[7px] rounded-full ${dot}`} />
      {status === 'active' ? 'Actief' : 'Vervallen'}
    </span>
  )
}

/** Woorden-tab: overzicht (incl. deprecated), nieuw woord aanmaken, bewerken, status togglen. */
export default function WoordenTab({ dialectId }) {
  const [woorden, setWoorden] = useState(null)
  const [pagina, setPagina] = useState(0)
  const [totaal, setTotaal] = useState(0)
  const [nieuw, setNieuw] = useState(LEEG_FORMULIER)
  const [bewerkId, setBewerkId] = useState(null)
  const [bewerkForm, setBewerkForm] = useState(LEEG_FORMULIER)
  const [fout, setFout] = useState('')

  const laadWoorden = async () => {
    const { data, count } = await getAlleWoorden(dialectId, pagina)
    setWoorden(data ?? [])
    setTotaal(count ?? 0)
  }

  useEffect(() => {
    let actief = true
    getAlleWoorden(dialectId, pagina).then(({ data, count }) => {
      if (!actief) return
      setWoorden(data ?? [])
      setTotaal(count ?? 0)
    })
    return () => {
      actief = false
    }
  }, [dialectId, pagina])

  async function aanmaken(e) {
    e.preventDefault()
    setFout('')
    const { error } = await maakWoord(dialectId, nieuw)
    if (error) {
      setFout('Aanmaken mislukt (bestaat het woord al?).')
      return
    }
    setNieuw(LEEG_FORMULIER)
    await laadWoorden()
  }

  function beginBewerken(w) {
    setBewerkId(w.id)
    setBewerkForm({
      dialectWord: w.dialect_word,
      dutchMeaning: w.dutch_meaning,
      exampleSentence: w.example_sentence ?? '',
      partOfSpeech: w.part_of_speech ?? '',
    })
  }

  async function opslaan(id) {
    await updateWoord(id, {
      dialect_word: bewerkForm.dialectWord,
      dutch_meaning: bewerkForm.dutchMeaning,
      example_sentence: bewerkForm.exampleSentence || null,
      part_of_speech: bewerkForm.partOfSpeech || null,
    })
    setBewerkId(null)
    await laadWoorden()
  }

  async function togglenStatus(w) {
    await updateWoord(w.id, { status: w.status === 'active' ? 'deprecated' : 'active' })
    await laadWoorden()
  }

  const laatstePagina = Math.max(0, Math.ceil(totaal / PAGINA_GROOTTE) - 1)

  return (
    <div className="mt-4 flex flex-col gap-6">
      <form onSubmit={aanmaken} className="rounded-kaart border border-zand-rand bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold tracking-tight">Nieuw woord</h2>
        <div className="mt-3 flex flex-col gap-3">
          <input
            required
            value={nieuw.dialectWord}
            onChange={(e) => setNieuw({ ...nieuw, dialectWord: e.target.value })}
            placeholder="Dialectwoord"
            className={veldKlasse()}
          />
          <input
            required
            value={nieuw.dutchMeaning}
            onChange={(e) => setNieuw({ ...nieuw, dutchMeaning: e.target.value })}
            placeholder="Nederlandse betekenis"
            className={veldKlasse()}
          />
          <input
            value={nieuw.exampleSentence}
            onChange={(e) => setNieuw({ ...nieuw, exampleSentence: e.target.value })}
            placeholder="Voorbeeldzin (optioneel)"
            className={veldKlasse()}
          />
          <input
            value={nieuw.partOfSpeech}
            onChange={(e) => setNieuw({ ...nieuw, partOfSpeech: e.target.value })}
            placeholder="Woordsoort (optioneel)"
            className={veldKlasse()}
          />
        </div>
        <Knop type="submit" className="mt-3">
          Toevoegen
        </Knop>
        {fout && <p className="mt-2 text-sm text-afgewezen-tekst">{fout}</p>}
      </form>

      {!woorden ? (
        <Laden />
      ) : (
        <>
          {/* Desktop: tabel */}
          <div className="hidden overflow-hidden rounded-kaart border border-zand-rand bg-white md:block">
            <div className="grid grid-cols-[1.1fr_1.3fr_1fr_.7fr] gap-4 bg-zand px-5 py-3 text-[13px] font-semibold tracking-[0.08em] text-steen uppercase">
              <div>Dialect</div>
              <div>Nederlands</div>
              <div>Bijgewerkt</div>
              <div>Status</div>
            </div>
            {woorden.map((w) => (
              <div key={w.id} className="border-t border-zand-rand px-5 py-3.5">
                {bewerkId === w.id ? (
                  <div className="flex flex-col gap-2">
                    {BEWERK_VELDEN.map(({ key, placeholder }) => (
                      <input
                        key={key}
                        value={bewerkForm[key]}
                        onChange={(e) => setBewerkForm({ ...bewerkForm, [key]: e.target.value })}
                        placeholder={placeholder}
                        className={veldKlasse()}
                      />
                    ))}
                    <div className="flex gap-2">
                      <Knop onClick={() => opslaan(w.id)}>Opslaan</Knop>
                      <Knop variant="secundair" onClick={() => setBewerkId(null)}>
                        Annuleren
                      </Knop>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-[1.1fr_1.3fr_1fr_.7fr] items-center gap-4">
                    <div className="font-display text-[21px] tracking-tight">{w.dialect_word}</div>
                    <div className="text-inkt-mild">{w.dutch_meaning}</div>
                    <div className="text-[15px] text-steen">{new Date(w.updated_at).toLocaleDateString('nl-NL')}</div>
                    <div className="flex items-center gap-2">
                      <WoordStatusPil status={w.status} />
                    </div>
                    <div className="col-span-4 mt-2 flex gap-2">
                      <Knop variant="secundair" onClick={() => beginBewerken(w)}>
                        Bewerken
                      </Knop>
                      <Knop variant="secundair" onClick={() => togglenStatus(w)}>
                        {w.status === 'active' ? 'Op vervallen zetten' : 'Activeren'}
                      </Knop>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Mobiel: kaartenlijst */}
          <ul className="flex flex-col gap-3 md:hidden">
            {woorden.map((w) => (
              <li key={w.id} className="rounded-kaart border border-zand-rand bg-white p-4 shadow-sm">
                {bewerkId === w.id ? (
                  <div className="flex flex-col gap-2">
                    {BEWERK_VELDEN.map(({ key, placeholder }) => (
                      <input
                        key={key}
                        value={bewerkForm[key]}
                        onChange={(e) => setBewerkForm({ ...bewerkForm, [key]: e.target.value })}
                        placeholder={placeholder}
                        className={veldKlasse()}
                      />
                    ))}
                    <div className="flex gap-2">
                      <Knop onClick={() => opslaan(w.id)}>Opslaan</Knop>
                      <Knop variant="secundair" onClick={() => setBewerkId(null)}>
                        Annuleren
                      </Knop>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-[21px] tracking-tight">{w.dialect_word}</span>
                      <WoordStatusPil status={w.status} />
                    </div>
                    <p className="text-inkt-mild">{w.dutch_meaning}</p>
                    <p className="text-[13px] text-steen">
                      Bijgewerkt {new Date(w.updated_at).toLocaleDateString('nl-NL')}
                    </p>
                    <div className="mt-1 flex gap-2">
                      <Knop variant="secundair" onClick={() => beginBewerken(w)}>
                        Bewerken
                      </Knop>
                      <Knop variant="secundair" onClick={() => togglenStatus(w)}>
                        {w.status === 'active' ? 'Op vervallen zetten' : 'Activeren'}
                      </Knop>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {totaal > PAGINA_GROOTTE && (
        <div className="flex items-center justify-between">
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
