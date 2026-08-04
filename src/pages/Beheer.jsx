import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { useDialect } from '../context/useDialect'
import BeheerGuard from '../components/BeheerGuard'
import WachtrijTab from '../components/beheer/WachtrijTab'
import WoordenTab from '../components/beheer/WoordenTab'
import InzendingenTab from '../components/beheer/InzendingenTab'
import { getWachtrij } from '../lib/beheer'

const TABS = [
  { key: 'wachtrij', label: 'Wachtrij', Component: WachtrijTab },
  { key: 'woorden', label: 'Woordenboek', Component: WoordenTab },
  { key: 'inzendingen', label: 'Inzendingen', Component: InzendingenTab },
]

/**
 * Beheerscherm van een dialect: wachtrij, woordbeheer en inzendingen.
 * Desktop (≥768px): maasgroene sidebar met de drie items (vervangt de
 * tab-knoppen); mobiel: horizontaal scrollbare tabs erboven.
 */
export default function Beheer() {
  const { dialect } = useDialect()
  const { user } = useAuth()
  const [tab, setTab] = useState('wachtrij')
  const [aantalWachtrij, setAantalWachtrij] = useState(0)

  // Los van de actieve tab: de tellerbadge moet ook kloppen als de wachtrij niet gemonteerd is.
  useEffect(() => {
    let actief = true
    getWachtrij(dialect.id).then(({ data }) => {
      if (actief) setAantalWachtrij((data ?? []).length)
    })
    return () => {
      actief = false
    }
  }, [dialect.id])

  const Actief = TABS.find((t) => t.key === tab).Component

  return (
    <BeheerGuard>
      <div className="md:flex md:items-stretch md:overflow-hidden md:rounded-kaart md:border md:border-zand-rand md:bg-white md:shadow-sm">
        {/* Mobiel: horizontaal scrollbare tabs */}
        <nav className="-mx-4 flex gap-2 overflow-x-auto border-b border-zand-rand px-4 pb-3 md:hidden">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-current={tab === t.key ? 'true' : undefined}
              className={`flex min-h-11 flex-none items-center gap-2 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap ${
                tab === t.key ? 'bg-maasgroen text-perkament' : 'bg-zand text-inkt-mild'
              }`}
            >
              {t.label}
              {t.key === 'wachtrij' && aantalWachtrij > 0 && (
                <span className="rounded-full bg-klei px-2 py-0.5 text-[13px] font-semibold text-white">
                  {aantalWachtrij}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Desktop: maasgroene sidebar */}
        <aside className="hidden w-[220px] flex-none flex-col gap-7 bg-maasgroen p-5 text-perkament md:flex">
          <div className="font-display text-2xl font-bold tracking-tight">
            Plat<span className="inline-block rotate-[4deg] text-klei-licht">!</span>
            <span className="ml-2 align-middle text-[13px] font-semibold tracking-[0.12em] text-maasgroen-mist uppercase">
              Beheer
            </span>
          </div>
          <nav className="flex flex-col gap-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? 'true' : undefined}
                className={`flex min-h-12 items-center justify-between rounded-xl px-4 text-[16px] font-semibold ${
                  tab === t.key ? 'bg-white/15' : 'text-maasgroen-mist hover:bg-white/10'
                }`}
              >
                <span>{t.label}</span>
                {t.key === 'wachtrij' && aantalWachtrij > 0 && (
                  <span className="rounded-full bg-klei px-2.5 py-0.5 text-[13px] font-semibold text-white">
                    {aantalWachtrij}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="mt-auto border-t border-white/20 pt-4 text-sm leading-snug text-maasgroen-mist">
            Editie <strong className="text-perkament">{dialect.name}</strong>
            <br />
            {user?.email}
          </div>
        </aside>

        <div className="min-w-0 md:flex-1 md:p-7">
          <Actief dialectId={dialect.id} onAantalChange={tab === 'wachtrij' ? setAantalWachtrij : undefined} />
        </div>
      </div>
    </BeheerGuard>
  )
}
