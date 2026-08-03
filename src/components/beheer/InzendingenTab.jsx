import { useEffect, useState } from 'react'
import { getInzendingen, keurInzendingGoed, wijsInzendingAf } from '../../lib/beheer'
import Laden from '../Laden'

/** Inzendingen-tab: pending woordinzendingen goedkeuren (met voorgevuld formulier) of afwijzen. */
export default function InzendingenTab({ dialectId }) {
  const [inzendingen, setInzendingen] = useState(null)
  const [formulieren, setFormulieren] = useState({}) // inzending-id -> formuliervelden
  const [fouten, setFouten] = useState({})
  const [bezig, setBezig] = useState(null)

  const laadInzendingen = async () => {
    const { data } = await getInzendingen(dialectId)
    setInzendingen(data ?? [])
  }

  useEffect(() => {
    let actief = true
    getInzendingen(dialectId).then(({ data }) => {
      if (actief) setInzendingen(data ?? [])
    })
    return () => {
      actief = false
    }
  }, [dialectId])

  function formulierVoor(inzending) {
    return (
      formulieren[inzending.id] ?? {
        dialectWord: inzending.original_word,
        dutchMeaning: inzending.dutch_meaning ?? '',
        exampleSentence: '',
        partOfSpeech: '',
      }
    )
  }

  function zetFormulier(inzending, wijziging) {
    setFormulieren((f) => ({ ...f, [inzending.id]: { ...formulierVoor(inzending), ...wijziging } }))
  }

  async function goedkeuren(inzending) {
    const formulier = formulierVoor(inzending)
    const dialectWord = formulier.dialectWord?.trim()
    const dutchMeaning = formulier.dutchMeaning?.trim()
    if (!dialectWord || !dutchMeaning) {
      setFouten((f) => ({ ...f, [inzending.id]: 'Vul dialectwoord en Nederlandse betekenis in.' }))
      return
    }
    setBezig(inzending.id)
    setFouten((f) => ({ ...f, [inzending.id]: '' }))
    const { error } = await keurInzendingGoed(inzending, { ...formulier, dialectWord, dutchMeaning })
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [inzending.id]: 'Goedkeuren mislukt (bestaat het woord al?).' }))
      return
    }
    await laadInzendingen()
  }

  async function afwijzen(inzending) {
    const reden = window.prompt('Reden voor afwijzing?')
    if (reden === null) return
    setBezig(inzending.id)
    await wijsInzendingAf(inzending.id, reden)
    setBezig(null)
    await laadInzendingen()
  }

  if (!inzendingen) return <Laden />

  if (inzendingen.length === 0) {
    return <p className="mt-4 text-gray-500">Geen openstaande inzendingen.</p>
  }

  return (
    <ul className="mt-4 space-y-4">
      {inzendingen.map((i) => {
        const formulier = formulierVoor(i)
        return (
          <li key={i.id} className="rounded border p-3">
            <p className="font-semibold">{i.original_word}</p>
            {i.dutch_meaning && <p className="text-gray-600">{i.dutch_meaning}</p>}
            {i.context_note && <p className="mt-1 text-sm text-gray-600">Toelichting: {i.context_note}</p>}
            <div className="mt-2 space-y-2">
              <input
                required
                value={formulier.dialectWord}
                onChange={(e) => zetFormulier(i, { dialectWord: e.target.value })}
                placeholder="Dialectwoord"
                className="w-full rounded border p-2"
              />
              <input
                required
                value={formulier.dutchMeaning}
                onChange={(e) => zetFormulier(i, { dutchMeaning: e.target.value })}
                placeholder="Nederlandse betekenis"
                className="w-full rounded border p-2"
              />
              <input
                value={formulier.exampleSentence}
                onChange={(e) => zetFormulier(i, { exampleSentence: e.target.value })}
                placeholder="Voorbeeldzin (optioneel)"
                className="w-full rounded border p-2"
              />
              <input
                value={formulier.partOfSpeech}
                onChange={(e) => zetFormulier(i, { partOfSpeech: e.target.value })}
                placeholder="Woordsoort (optioneel)"
                className="w-full rounded border p-2"
              />
            </div>
            <div className="mt-2 flex gap-2">
              <button
                disabled={bezig === i.id}
                onClick={() => goedkeuren(i)}
                className="rounded bg-emerald-700 px-3 py-1 text-sm font-semibold text-white disabled:opacity-50"
              >
                Goedkeuren
              </button>
              <button
                disabled={bezig === i.id}
                onClick={() => afwijzen(i)}
                className="rounded border px-3 py-1 text-sm disabled:opacity-50"
              >
                Afwijzen
              </button>
            </div>
            {fouten[i.id] && <p className="mt-2 text-sm text-red-700">{fouten[i.id]}</p>}
          </li>
        )
      })}
    </ul>
  )
}
