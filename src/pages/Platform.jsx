import { useEffect, useState } from 'react'
import PlatformGuard from '../components/PlatformGuard'
import { getDialectAanvragen, getAlleDialecten, keurDialectAanvraagGoed, wijsDialectAanvraagAf } from '../lib/platform'
import { stuurNotificatie } from '../lib/notificaties'
import Knop from '../components/ui/Knop'
import AfwijsModal from '../components/ui/AfwijsModal'
import Laden from '../components/Laden'

/** Platform-beheerscherm: dialect-aanvragen beoordelen en overzicht van alle dialecten. */
export default function Platform() {
  const [aanvragen, setAanvragen] = useState(null)
  const [dialecten, setDialecten] = useState(null)
  const [fouten, setFouten] = useState({})
  const [bezig, setBezig] = useState(null)
  const [afTeWijzen, setAfTeWijzen] = useState(null)

  const laadAanvragen = async () => {
    const { data } = await getDialectAanvragen()
    setAanvragen(data ?? [])
  }

  const laadDialecten = async () => {
    const { data } = await getAlleDialecten()
    setDialecten(data ?? [])
  }

  useEffect(() => {
    let actief = true
    getDialectAanvragen().then(({ data }) => {
      if (actief) setAanvragen(data ?? [])
    })
    getAlleDialecten().then(({ data }) => {
      if (actief) setDialecten(data ?? [])
    })
    return () => {
      actief = false
    }
  }, [])

  async function goedkeuren(aanvraag) {
    setBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { error } = await keurDialectAanvraagGoed(aanvraag)
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [aanvraag.id]: error.message ?? 'Goedkeuren mislukt.' }))
      return
    }
    stuurNotificatie('dialect_goedgekeurd', aanvraag.id)
    await Promise.all([laadAanvragen(), laadDialecten()])
  }

  async function afwijzen(aanvraag, reden) {
    setBezig(aanvraag.id)
    setFouten((f) => ({ ...f, [aanvraag.id]: '' }))
    const { error } = await wijsDialectAanvraagAf(aanvraag.id, reden)
    setBezig(null)
    if (error) {
      setFouten((f) => ({ ...f, [aanvraag.id]: 'Afwijzen mislukt (is de aanvraag al afgehandeld?).' }))
      return
    }
    await laadAanvragen()
  }

  return (
    <PlatformGuard>
      <div className="flex flex-col gap-8">
        <h1 className="font-display text-display-l font-semibold tracking-tight">Platform</h1>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight">Dialect-aanvragen</h2>
          <div className="rounded-2xl bg-zand p-4 text-[15px] text-inkt-mild">
            Bij goedkeuren wordt de aanvrager automatisch beheerder van het nieuwe dialect.
          </div>
          {!aanvragen ? (
            <Laden />
          ) : aanvragen.length === 0 ? (
            <p className="text-inkt-mild">Geen openstaande dialect-aanvragen.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {aanvragen.map((a) => (
                <li key={a.id} className="rounded-kaart border border-zand-rand bg-white p-5 shadow-sm">
                  <p className="text-[13px] text-steen">{new Date(a.created_at).toLocaleDateString('nl-NL')}</p>
                  <p className="mt-1 font-display text-[21px] tracking-tight">{a.name}</p>
                  {a.region && <p className="mt-1 text-[15px] text-inkt-mild">Regio: {a.region}</p>}
                  <p className="mt-1 text-[15px] text-inkt-mild">Motivatie: {a.motivation}</p>
                  <div className="mt-3 flex gap-2.5">
                    <Knop disabled={bezig === a.id} onClick={() => goedkeuren(a)}>
                      Goedkeuren
                    </Knop>
                    <Knop variant="secundair" disabled={bezig === a.id} onClick={() => setAfTeWijzen(a)}>
                      Afwijzen
                    </Knop>
                  </div>
                  {fouten[a.id] && <p className="mt-2 text-sm text-afgewezen-tekst">{fouten[a.id]}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight">Dialecten</h2>
          {!dialecten ? (
            <Laden />
          ) : (
            <div className="overflow-hidden rounded-kaart border border-zand-rand bg-white">
              <div className="grid grid-cols-[1.2fr_1fr_.8fr_.7fr] gap-4 bg-zand px-5 py-3 text-[13px] font-semibold tracking-[0.08em] text-steen uppercase">
                <div>Naam</div>
                <div>Slug</div>
                <div>AI</div>
                <div>Status</div>
              </div>
              {dialecten.map((d) => (
                <div
                  key={d.id}
                  className="grid grid-cols-[1.2fr_1fr_.8fr_.7fr] items-center gap-4 border-t border-zand-rand px-5 py-3.5"
                >
                  <div className="font-display text-[19px] tracking-tight">{d.name}</div>
                  <div className="text-[15px] text-inkt-mild">{d.slug}</div>
                  <div className="text-[15px] text-inkt-mild">{d.ai_enabled ? 'aan' : 'uit'}</div>
                  <div className="text-[15px] text-inkt-mild">{d.status}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {afTeWijzen && (
          <AfwijsModal
            onSluit={() => setAfTeWijzen(null)}
            onBevestig={(reden) => {
              const aanvraag = afTeWijzen
              setAfTeWijzen(null)
              afwijzen(aanvraag, reden)
            }}
          />
        )}
      </div>
    </PlatformGuard>
  )
}
