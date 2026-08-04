import { useEffect, useRef, useState } from 'react'
import Knop from './Knop'
import { veldKlasse } from './Veld'

/**
 * Modal voor het afwijzen met reden (vervangt window.prompt). De reden mag
 * leeg blijven — net als bij de oude prompt betekent dat "geen reden opgegeven".
 * Sluit via Annuleren, Escape of klik op de achtergrond; bevestigen geeft de
 * getrimde reden door aan `onBevestig`.
 *
 * @param {{ onBevestig: (reden: string) => void, onSluit: () => void }} props
 */
export default function AfwijsModal({ onBevestig, onSluit }) {
  const [reden, setReden] = useState('')
  const veldRef = useRef(null)

  useEffect(() => {
    veldRef.current?.focus()
    function opToets(e) {
      if (e.key === 'Escape') onSluit()
    }
    document.addEventListener('keydown', opToets)
    return () => document.removeEventListener('keydown', opToets)
  }, [onSluit])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inkt/40 p-4"
      onClick={onSluit}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="afwijs-titel"
        className="w-full max-w-md rounded-kaart border border-zand-rand bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="afwijs-titel" className="font-display text-xl font-semibold tracking-tight">
          Reden voor afwijzing
        </h2>
        <textarea
          ref={veldRef}
          rows={3}
          value={reden}
          onChange={(e) => setReden(e.target.value)}
          placeholder="Optioneel — de aanvrager krijgt deze reden te zien"
          className={veldKlasse({ className: 'mt-4' })}
        />
        <div className="mt-5 flex justify-end gap-2.5">
          <Knop variant="secundair" onClick={onSluit}>
            Annuleren
          </Knop>
          <Knop onClick={() => onBevestig(reden.trim())}>Afwijzen</Knop>
        </div>
      </div>
    </div>
  )
}
