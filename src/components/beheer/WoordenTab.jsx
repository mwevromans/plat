import { useEffect, useState } from 'react'
import { getAlleWoorden, maakWoord, updateWoord } from '../../lib/beheer'
import { PAGINA_GROOTTE } from '../../lib/woorden'
import Laden from '../Laden'

const LEEG_FORMULIER = { dialectWord: '', dutchMeaning: '', exampleSentence: '', partOfSpeech: '' }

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
    <div>
      <form onSubmit={aanmaken} className="mt-4 rounded border p-3">
        <h2 className="font-semibold">Nieuw woord</h2>
        <input
          required
          value={nieuw.dialectWord}
          onChange={(e) => setNieuw({ ...nieuw, dialectWord: e.target.value })}
          placeholder="Dialectwoord"
          className="mt-2 w-full rounded border p-2"
        />
        <input
          required
          value={nieuw.dutchMeaning}
          onChange={(e) => setNieuw({ ...nieuw, dutchMeaning: e.target.value })}
          placeholder="Nederlandse betekenis"
          className="mt-2 w-full rounded border p-2"
        />
        <input
          value={nieuw.exampleSentence}
          onChange={(e) => setNieuw({ ...nieuw, exampleSentence: e.target.value })}
          placeholder="Voorbeeldzin (optioneel)"
          className="mt-2 w-full rounded border p-2"
        />
        <input
          value={nieuw.partOfSpeech}
          onChange={(e) => setNieuw({ ...nieuw, partOfSpeech: e.target.value })}
          placeholder="Woordsoort (optioneel)"
          className="mt-2 w-full rounded border p-2"
        />
        <button type="submit" className="mt-2 rounded bg-emerald-700 px-3 py-1 text-sm font-semibold text-white">
          Toevoegen
        </button>
        {fout && <p className="mt-2 text-sm text-red-700">{fout}</p>}
      </form>

      {!woorden ? (
        <Laden />
      ) : (
        <ul className="mt-4 divide-y">
          {woorden.map((w) => (
            <li key={w.id} className="p-2">
              {bewerkId === w.id ? (
                <div className="space-y-2">
                  <input
                    value={bewerkForm.dialectWord}
                    onChange={(e) => setBewerkForm({ ...bewerkForm, dialectWord: e.target.value })}
                    className="w-full rounded border p-2"
                  />
                  <input
                    value={bewerkForm.dutchMeaning}
                    onChange={(e) => setBewerkForm({ ...bewerkForm, dutchMeaning: e.target.value })}
                    className="w-full rounded border p-2"
                  />
                  <input
                    value={bewerkForm.exampleSentence}
                    onChange={(e) => setBewerkForm({ ...bewerkForm, exampleSentence: e.target.value })}
                    placeholder="Voorbeeldzin"
                    className="w-full rounded border p-2"
                  />
                  <input
                    value={bewerkForm.partOfSpeech}
                    onChange={(e) => setBewerkForm({ ...bewerkForm, partOfSpeech: e.target.value })}
                    placeholder="Woordsoort"
                    className="w-full rounded border p-2"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => opslaan(w.id)} className="rounded bg-emerald-700 px-3 py-1 text-sm font-semibold text-white">
                      Opslaan
                    </button>
                    <button onClick={() => setBewerkId(null)} className="rounded border px-3 py-1 text-sm">
                      Annuleren
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{w.dialect_word}</span>
                    <span className="ml-2 text-gray-600">{w.dutch_meaning}</span>
                    <span
                      className={`ml-2 rounded px-2 py-0.5 text-xs font-semibold ${
                        w.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {w.status === 'active' ? 'Actief' : 'Vervallen'}
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => beginBewerken(w)} className="rounded border px-3 py-1 text-sm">
                      Bewerken
                    </button>
                    <button onClick={() => togglenStatus(w)} className="rounded border px-3 py-1 text-sm">
                      {w.status === 'active' ? 'Op vervallen zetten' : 'Activeren'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {totaal > PAGINA_GROOTTE && (
        <div className="mt-4 flex items-center justify-between">
          <button disabled={pagina === 0} onClick={() => setPagina(pagina - 1)} className="rounded border px-3 py-1 disabled:opacity-40">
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
