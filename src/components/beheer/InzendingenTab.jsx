import { useEffect, useState } from 'react'
import { getInzendingen, keurInzendingGoed, wijsInzendingAf } from '../../lib/beheer'
import Knop from '../ui/Knop'
import { veldKlasse } from '../ui/Veld'
import AfwijsModal from '../ui/AfwijsModal'
import Laden from '../Laden'

/** Inzendingen-tab: pending woordinzendingen goedkeuren (met voorgevuld formulier) of afwijzen. */
export default function InzendingenTab({ dialectId }) {
  const [inzendingen, setInzendingen] = useState(null)
  const [formulieren, setFormulieren] = useState({}) // inzending-id -> formuliervelden
  const [fouten, setFouten] = useState({})
  const [bezig, setBezig] = useState(null)
  const [afTeWijzen, setAfTeWijzen] = useState(null)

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

  async function afwijzen(inzending, reden) {
    setBezig(inzending.id)
    await wijsInzendingAf(inzending.id, reden)
    setBezig(null)
    await laadInzendingen()
  }

  if (!inzendingen) return <Laden />

  if (inzendingen.length === 0) {
    return <p className="mt-4 text-inkt-mild">Geen openstaande inzendingen.</p>
  }

  return (
    <>
    <ul className="mt-4 flex flex-col gap-4">
      {inzendingen.map((i) => {
        const formulier = formulierVoor(i)
        return (
          <li key={i.id} className="rounded-kaart border border-zand-rand bg-white p-5 shadow-sm">
            <p className="font-display text-[21px] tracking-tight">{i.original_word}</p>
            {i.dutch_meaning && <p className="mt-1 text-inkt-mild">{i.dutch_meaning}</p>}
            {i.context_note && (
              <p className="mt-1 text-[15px] text-inkt-mild">Toelichting: {i.context_note}</p>
            )}
            <div className="mt-3 flex flex-col gap-2.5">
              <input
                required
                value={formulier.dialectWord}
                onChange={(e) => zetFormulier(i, { dialectWord: e.target.value })}
                placeholder="Dialectwoord"
                className={veldKlasse()}
              />
              <input
                required
                value={formulier.dutchMeaning}
                onChange={(e) => zetFormulier(i, { dutchMeaning: e.target.value })}
                placeholder="Nederlandse betekenis"
                className={veldKlasse()}
              />
              <input
                value={formulier.exampleSentence}
                onChange={(e) => zetFormulier(i, { exampleSentence: e.target.value })}
                placeholder="Voorbeeldzin (optioneel)"
                className={veldKlasse()}
              />
              <input
                value={formulier.partOfSpeech}
                onChange={(e) => zetFormulier(i, { partOfSpeech: e.target.value })}
                placeholder="Woordsoort (optioneel)"
                className={veldKlasse()}
              />
            </div>
            <div className="mt-3 flex gap-2.5">
              <Knop disabled={bezig === i.id} onClick={() => goedkeuren(i)}>
                Goedkeuren
              </Knop>
              <Knop variant="secundair" disabled={bezig === i.id} onClick={() => setAfTeWijzen(i)}>
                Afwijzen
              </Knop>
            </div>
            {fouten[i.id] && <p className="mt-2 text-sm text-afgewezen-tekst">{fouten[i.id]}</p>}
          </li>
        )
      })}
    </ul>

    {afTeWijzen && (
      <AfwijsModal
        onSluit={() => setAfTeWijzen(null)}
        onBevestig={(reden) => {
          const inzending = afTeWijzen
          setAfTeWijzen(null)
          afwijzen(inzending, reden)
        }}
      />
    )}
    </>
  )
}
