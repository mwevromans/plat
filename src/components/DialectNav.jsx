import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'

const TABS = [
  { pad: 'woordenboek', label: 'Woordenboek' },
  { pad: 'vertalingen', label: 'Vertalingen' },
  { pad: 'vertalen', label: 'Vertalen' },
  { pad: 'insturen', label: 'Insturen' },
]

/** #9A9081 (inactieve tabbar-tekst) staat niet in de design-tokens — arbitrary value. */
const TAB_INACTIEF = 'text-[#9A9081]'

const tabbarKlasse = ({ isActive }) =>
  `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold ${
    isActive ? 'text-maasgroen' : TAB_INACTIEF
  }`

const desktopTabKlasse = ({ isActive }) =>
  `whitespace-nowrap px-1 py-2 ${isActive ? 'border-b-2 border-maasgroen font-semibold text-maasgroen' : 'text-inkt-mild'}`

/**
 * Subnavigatie binnen een dialect. Twee presentaties in één component:
 * - Mobiel (<768px): vaste tabbar onderin met 5 items (de 4 dialect-tabs +
 *   "Mijn" → /mijn-aanvragen, buiten de dialect-route). Beheer staat hier
 *   NIET in, want beheer is desktop-first.
 * - Desktop (≥768px): navigatierij onder de header met de dialect-tabs,
 *   Beheer (indien bevoegd) en de account-links (mijn-aanvragen/platform/
 *   in- of uitloggen) — vervangt hier Layout's header-links.
 * Beheer-tab is puur UX; RLS bewaakt de echte toegang.
 */
export default function DialectNav() {
  const { dialect } = useDialect()
  const { user, uitloggen, isBeheerderVan, isPlatformAdmin } = useAuth()
  const magBeheren = isBeheerderVan(dialect.id)

  return (
    <>
      <nav
        aria-label="Hoofdnavigatie"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-zand-rand bg-perkament pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {TABS.map(({ pad, label }) => (
          <NavLink key={pad} to={`/${dialect.slug}/${pad}`} className={tabbarKlasse}>
            {({ isActive }) => (
              <>
                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-klei' : 'bg-transparent'}`} />
                {label}
              </>
            )}
          </NavLink>
        ))}
        <NavLink to="/mijn-aanvragen" className={tabbarKlasse}>
          {({ isActive }) => (
            <>
              <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-klei' : 'bg-transparent'}`} />
              Mijn
            </>
          )}
        </NavLink>
      </nav>

      <nav
        aria-label="Dialectnavigatie"
        className="hidden border-b border-zand-rand md:flex md:items-center md:justify-between md:px-4"
      >
        <div className="flex gap-4 overflow-x-auto">
          {TABS.map(({ pad, label }) => (
            <NavLink key={pad} to={`/${dialect.slug}/${pad}`} className={desktopTabKlasse}>
              {label}
            </NavLink>
          ))}
          {magBeheren && (
            <NavLink to={`/${dialect.slug}/beheer`} className={desktopTabKlasse}>
              Beheer
            </NavLink>
          )}
        </div>
        <div className="flex items-center gap-4 py-2 text-sm font-semibold">
          {user ? (
            <>
              <Link to="/mijn-aanvragen" className="whitespace-nowrap">Mijn aanvragen</Link>
              {isPlatformAdmin && <Link to="/platform" className="whitespace-nowrap">Platform</Link>}
              <button onClick={uitloggen} className="cursor-pointer whitespace-nowrap">Uitloggen</button>
            </>
          ) : (
            <Link to="/inloggen" className="whitespace-nowrap">Inloggen</Link>
          )}
        </div>
      </nav>
    </>
  )
}
