import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getWoordBySlug } from '../lib/woorden'
import Laden from '../components/Laden'

export default function Woord() {
  const { dialect } = useDialect()
  const { woordSlug } = useParams()
  const [woord, setWoord] = useState(undefined) // undefined = laden, null = niet gevonden

  useEffect(() => {
    let actief = true
    getWoordBySlug(dialect.id, woordSlug).then(({ data }) => {
      if (!actief) return
      setWoord(data ?? null)
    })
    return () => { actief = false }
  }, [dialect.id, woordSlug])

  if (woord === undefined) return <Laden />
  if (woord === null) {
    return (
      <div>
        <p>Dit woord bestaat niet (meer).</p>
        <Link to={`/${dialect.slug}/woordenboek`} className="underline">Terug naar het woordenboek</Link>
      </div>
    )
  }

  return (
    <article>
      <h1 className="text-3xl font-bold">{woord.dialect_word}</h1>
      {woord.part_of_speech && <p className="text-sm italic text-gray-500">{woord.part_of_speech}</p>}
      <p className="mt-3 text-lg">{woord.dutch_meaning}</p>
      {woord.example_sentence && (
        <blockquote className="mt-4 border-l-4 pl-3 italic">{woord.example_sentence}</blockquote>
      )}
      {woord.etymology && (
        <section className="mt-4">
          <h2 className="font-semibold">Herkomst</h2>
          <p>{woord.etymology}</p>
        </section>
      )}
      <Link to={`/${dialect.slug}/woordenboek`} className="mt-6 inline-block underline">
        ← Woordenboek
      </Link>
    </article>
  )
}
