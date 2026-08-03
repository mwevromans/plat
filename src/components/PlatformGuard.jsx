import { useAuth } from '../context/useAuth'
import Laden from './Laden'

/** Beveiligt platformbeheerpagina's tegen niet-platformbeheerders. Puur UX: RLS is de echte beveiligingsgrens. */
export default function PlatformGuard({ children }) {
  const { laden, rechtenLaden, isPlatformAdmin } = useAuth()

  if (laden || rechtenLaden) return <Laden />

  if (!isPlatformAdmin) {
    return <p className="p-4 text-red-700">Je bent geen platformbeheerder.</p>
  }

  return children
}
