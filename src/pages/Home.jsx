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
      <div className="mt-4 rounded bg-blue-50 p-3 text-sm text-gray-700">
        <p>Zoek dialectwoorden op in het woordenboek. Dien zinnen in voor vertaling door de beheerder van het dialect, bekijk de vertaalgeschiedenis, en stuur zelf woorden in voor het woordenboek.</p>
      </div>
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
      <Link to="/dialect-aanvragen" className="mt-4 inline-block underline">
        Staat jouw dialect er niet bij? Vraag het aan →
      </Link>
    </div>
  )
}
