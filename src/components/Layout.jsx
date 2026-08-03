import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Layout() {
  const { user, uitloggen, isPlatformAdmin } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 border-b bg-white">
        <nav className="mx-auto flex max-w-3xl items-center justify-between p-3">
          <Link to="/" className="text-lg font-bold">Plat!</Link>
          {user ? (
            <div className="flex items-center gap-3">
              <Link to="/mijn-aanvragen" className="text-sm underline">Mijn aanvragen</Link>
              {isPlatformAdmin && <Link to="/platform" className="text-sm underline">Platform</Link>}
              <button onClick={uitloggen} className="text-sm underline">Uitloggen</button>
            </div>
          ) : (
            <Link to="/inloggen" className="text-sm underline">Inloggen</Link>
          )}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <Outlet />
      </main>
      <footer className="border-t p-3 text-center text-xs text-gray-500">
        Plat! v{__APP_VERSION__}
      </footer>
    </div>
  )
}
