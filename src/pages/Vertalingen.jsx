import { useEffect, useState } from 'react'
import { useDialect } from '../context/useDialect'
import { getPubliekeVertalingen } from '../lib/aanvragen'
import { PAGINA_GROOTTE } from '../lib/woorden'
import MaasLijn from '../components/ui/MaasLijn'
import Knop from '../components/ui/Knop'
import Laden from '../components/Laden'

export default function Vertalingen() {
  const { dialect } = useDialect()
  const [pagina, setPagina] = useState(0)
  const [vertalingen, setVertalingen] = useState(null)
  const [totaal, setTotaal] = useState(0)

  // Haal vertaalde aanvragen op voor de huidge pagina.
  useEffect(() => {
    let actief = true
    const ophalen = async () => {
      const { data, count } = await getPubliekeVertalingen(dialect.id, pagina)
      if (!actief) return
      setVertalingen(data ?? [])
      setTotaal(count ?? 0)
    }
    ophalen()
    return () => {
      actief = false
    }
  }, [dialect.id, pagina])

  const laatstePagina = Math.max(0, Math.ceil(totaal / PAGINA_GROOTTE) - 1)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-display-l font-semibold tracking-tight">Vertalingen</h1>
      <p className="text-[16px] text-inkt-mild">Alles wat de kenners al vertaalden — voor iedereen zichtbaar.</p>
      {!vertalingen ? (
        <Laden />
      ) : vertalingen.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-inkt-mild">Nog geen vertalingen.</p>
          <Knop as="Link" to={`/${dialect.slug}/vertalen`} variant="secundair">
            Zelf iets laten vertalen
          </Knop>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {vertalingen.map((v) => (
              <li
                key={v.id}
                className="flex flex-col gap-2 rounded-kaart border border-zand-rand bg-white p-[18px] shadow-sm"
              >
                <p className="text-[15px] leading-snug text-inkt-mild">&ldquo;{v.source_text}&rdquo;</p>
                <MaasLijn className="h-2 w-[70px] text-klei" />
                <p className="font-display text-[22px] text-maasgroen">{v.translated_text}</p>
                <p className="text-[13px] text-steen">
                  {new Date(v.translated_at).toLocaleDateString('nl-NL')}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between">
            <Knop variant="secundair" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
              Vorige
            </Knop>
            <span className="text-sm text-steen">
              Pagina {pagina + 1} van {laatstePagina + 1}
            </span>
            <Knop variant="secundair" disabled={pagina >= laatstePagina} onClick={() => setPagina(pagina + 1)}>
              Volgende
            </Knop>
          </div>
          <Knop as="Link" to={`/${dialect.slug}/vertalen`} variant="secundair" className="self-start">
            Zelf iets laten vertalen
          </Knop>
        </>
      )}
    </div>
  )
}
