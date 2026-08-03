import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'

const TABS = [
  { pad: 'woordenboek', label: 'Woordenboek' },
  { pad: 'vertalingen', label: 'Vertalingen' },
  { pad: 'vertalen', label: 'Vertalen' },
  { pad: 'insturen', label: 'Insturen' },
]

const tabKlasse = ({ isActive }) =>
  `whitespace-nowrap px-1 py-2 ${isActive ? 'border-b-2 font-semibold' : ''}`

/** Subnavigatie binnen een dialect. Beheer-tab is puur UX; RLS bewaakt de echte toegang. */
export default function DialectNav() {
  const { dialect } = useDialect()
  const { isBeheerderVan } = useAuth()

  return (
    <nav className="flex gap-4 overflow-x-auto border-b">
      {TABS.map(({ pad, label }) => (
        <NavLink key={pad} to={`/${dialect.slug}/${pad}`} className={tabKlasse}>
          {label}
        </NavLink>
      ))}
      {isBeheerderVan(dialect.id) && (
        <NavLink to={`/${dialect.slug}/beheer`} className={tabKlasse}>
          Beheer
        </NavLink>
      )}
    </nav>
  )
}
