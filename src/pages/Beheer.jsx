import { useState } from 'react'
import { useDialect } from '../context/useDialect'
import BeheerGuard from '../components/BeheerGuard'
import WachtrijTab from '../components/beheer/WachtrijTab'
import WoordenTab from '../components/beheer/WoordenTab'
import InzendingenTab from '../components/beheer/InzendingenTab'

const TABS = [
  { key: 'wachtrij', label: 'Wachtrij', Component: WachtrijTab },
  { key: 'woorden', label: 'Woorden', Component: WoordenTab },
  { key: 'inzendingen', label: 'Inzendingen', Component: InzendingenTab },
]

/** Beheerscherm van een dialect: wachtrij, woordbeheer en inzendingen als tabs. */
export default function Beheer() {
  const { dialect } = useDialect()
  const [tab, setTab] = useState('wachtrij')

  const Actief = TABS.find((t) => t.key === tab).Component

  return (
    <BeheerGuard>
      <div>
        <h1 className="text-2xl font-bold">Beheer {dialect.name}</h1>
        <nav className="mt-4 flex gap-4 border-b">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`whitespace-nowrap px-1 py-2 ${tab === t.key ? 'border-b-2 font-semibold' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <Actief dialectId={dialect.id} />
      </div>
    </BeheerGuard>
  )
}
