import { useEffect, useState } from 'react'
import { Outlet, useParams, useLocation, Link } from 'react-router-dom'
import { DialectContext } from './useDialect'
import { getDialectBySlug } from '../lib/dialecten'
import Laden from '../components/Laden'
import DialectNav from '../components/DialectNav'
import Woordmerk from '../components/ui/Woordmerk'

export function DialectProvider() {
  const { dialectSlug } = useParams()
  const { pathname } = useLocation()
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
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-10 border-b border-zand-rand bg-perkament pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-5xl items-center justify-between p-3">
            <Link to="/"><Woordmerk /></Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-veld-rand bg-white px-4 text-[15px] font-semibold text-maasgroen md:hidden"
            >
              {dialect.name} <span className="text-steen">▾</span>
            </Link>
          </div>
        </header>
        <DialectNav />
        <main
          key={pathname}
          className="mx-auto w-full max-w-5xl flex-1 animate-[platfade_0.25s_ease] p-4 pb-[calc(56px+env(safe-area-inset-bottom)+16px)] md:pb-4"
        >
          <Outlet />
        </main>
      </div>
    </DialectContext.Provider>
  )
}
