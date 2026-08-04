import { useAuth } from '../context/useAuth'
import Laden from './Laden'

/** Beveiligt platformbeheerpagina's tegen niet-platformbeheerders. Puur UX: RLS is de echte beveiligingsgrens. */
export default function PlatformGuard({ children }) {
  const { laden, rechtenLaden, isPlatformAdmin } = useAuth()

  if (laden || rechtenLaden) return <Laden />

  if (!isPlatformAdmin) {
    return (
      <div className="rounded-kaart border border-afgewezen-zacht bg-white p-5 text-afgewezen-tekst shadow-sm">
        Je bent geen platformbeheerder.
      </div>
    )
  }

  return children
}
