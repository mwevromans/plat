import { useEffect, useState } from 'react'
import { Outlet, useParams, Link } from 'react-router-dom'
import { DialectContext } from './useDialect'
import { getDialectBySlug } from '../lib/dialecten'
import Laden from '../components/Laden'
import DialectNav from '../components/DialectNav'

export function DialectProvider() {
  const { dialectSlug } = useParams()
  const [dialect, setDialect] = useState(null)
  const [geladenSlug, setGeladenSlug] = useState(null)

  useEffect(() => {
    let actief = true

    getDialectBySlug(dialectSlug).then(({ data }) => {
      if (!actief) return
      setDialect(data ?? null)
      setGeladenSlug(dialectSlug)
    })

    return () => { actief = false }
  }, [dialectSlug])

  if (geladenSlug !== dialectSlug) return <Laden />
  if (!dialect) {
    return (
      <div className="p-4">
        <p>Dit dialect bestaat niet (meer).</p>
        <Link to="/" className="underline">Terug naar het overzicht</Link>
      </div>
    )
  }

  return (
    <DialectContext.Provider value={{ dialect }}>
      <DialectNav />
      <Outlet />
    </DialectContext.Provider>
  )
}
