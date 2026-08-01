import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActieveDialecten } from '../lib/dialecten'
import Laden from '../components/Laden'

export default function Home() {
  const [dialecten, setDialecten] = useState(null)

  useEffect(() => {
    getActieveDialecten().then(({ data }) => setDialecten(data ?? []))
  }, [])

  if (!dialecten) return <Laden />

  return (
    <div>
      <h1 className="text-2xl font-bold">Plat!</h1>
      <p className="mt-2">Woordenboek en vertalingen voor jouw dialect.</p>
      <ul className="mt-4 space-y-2">
        {dialecten.map((d) => (
          <li key={d.id}>
            <Link
              to={`/${d.slug}/woordenboek`}
              className="block rounded border p-3 hover:bg-gray-50"
            >
              <span className="font-semibold">{d.name}</span>
              {d.region && <span className="ml-2 text-sm text-gray-500">{d.region}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
