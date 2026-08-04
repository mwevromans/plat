/**
 * Gedeelde klassen voor input/textarea-velden (radius-veld, veld-rand).
 * Bewust een klassenstring-functie i.p.v. een componentwrapper: bestaande
 * formulieren gebruiken native <input>/<textarea> met eigen props (type,
 * value, onChange, placeholder, ...) — die zou een wrapper alleen moeten
 * doorgeven zonder toegevoegde waarde, en verstoort de bestaande markup meer
 * dan nodig. Gebruik: `<input className={veldKlasse()} ... />`.
 * De focus-ring komt uit de globale `:focus-visible`-stijl (src/index.css),
 * dus die hoeft hier niet herhaald te worden.
 *
 * @param {{ groot?: boolean, className?: string }} [opts]
 * @returns {string}
 */
export function veldKlasse({ groot = false, className = '' } = {}) {
  return `w-full rounded-veld border-[1.5px] border-veld-rand bg-white px-[18px] ${
    groot ? 'py-4 text-lg' : 'py-3.5 text-base'
  } text-inkt ${className}`
}

export default veldKlasse
