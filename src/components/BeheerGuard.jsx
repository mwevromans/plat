import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'
import Laden from './Laden'

/** Beveiligt beheerpagina's tegen niet-beheerders. Puur UX: RLS is de echte beveiligingsgrens. */
export default function BeheerGuard({ children }) {
  const { dialect } = useDialect()
  const { laden, rechtenLaden, isBeheerderVan } = useAuth()

  if (laden || rechtenLaden) return <Laden />

  if (!isBeheerderVan(dialect.id)) {
    return (
      <div className="rounded-kaart border border-afgewezen-zacht bg-white p-5 text-afgewezen-tekst shadow-sm">
        Je bent geen beheerder van dit dialect.
      </div>
    )
  }

  return children
}
