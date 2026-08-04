import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import Woordmerk from './ui/Woordmerk'

/**
 * Routes zonder dialect-context krijgen hier hun header + footer. Alle
 * overige routes zijn `/:dialectSlug/*` — die krijgen hun header (incl.
 * dialect-chip) en navigatie (tabbar mobiel / navigatierij desktop) van
 * `DialectProvider` + `DialectNav` (zie context/DialectContext.jsx), omdat
 * de dialectnaam daar leeft en niet aan Layout doorgegeven wordt (geen
 * nieuwe state-architectuur). Zo blijft de tabbar/chip beperkt tot
 * dialect-routes, precies zoals de spec vraagt.
 */
const ZONDER_DIALECT = new Set(['/', '/inloggen', '/mijn-aanvragen', '/dialect-aanvragen', '/platform'])

export default function Layout() {
  const { user, uitloggen, isPlatformAdmin } = useAuth()
  const { pathname } = useLocation()
  const genormaliseerdPad = pathname.toLowerCase().replace(/\/+$/, '') || '/'

  if (!ZONDER_DIALECT.has(genormaliseerdPad)) {
    return <Outlet />
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-zand-rand bg-perkament pt-[env(safe-area-inset-top)]">
        <nav className="mx-auto flex max-w-5xl items-center justify-between p-3">
          <Link to="/"><Woordmerk /></Link>
          {user ? (
            <div className="flex items-center gap-4 text-sm font-semibold">
              <Link to="/mijn-aanvragen">Mijn aanvragen</Link>
              {isPlatformAdmin && <Link to="/platform">Platform</Link>}
              <button onClick={uitloggen} className="cursor-pointer">Uitloggen</button>
            </div>
          ) : (
            <Link to="/inloggen" className="text-sm font-semibold">Inloggen</Link>
          )}
        </nav>
      </header>
      <main key={pathname} className="mx-auto w-full max-w-5xl flex-1 animate-[platfade_0.25s_ease] p-4">
        <Outlet />
      </main>
      <footer className="border-t border-zand-rand p-3 text-center text-[13px] text-steen">
        Plat! v{__APP_VERSION__}
      </footer>
    </div>
  )
}
