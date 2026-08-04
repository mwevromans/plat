/**
 * Toegankelijke toggle-switch (geen checkbox): `role="switch"`, `aria-checked`
 * volgt `checked`. Vervangt overal de oude isPublic-checkbox-presentatie —
 * zelfde boolean-state, andere weergave. De klikbare `<button>` is minimaal
 * 44×44px (touch target); de zichtbare pil daarbinnen blijft 44×26px zoals
 * in het ontwerp, en kleurt maasgroen zodra hij aan staat.
 *
 * @param {{ checked: boolean, onChange: (volgende: boolean) => void, label?: string, id?: string, className?: string }} props
 *   `id` is optioneel — geef 'm mee om een `<label htmlFor>` te koppelen (bijv. om een
 *   hele rij tekst klikbaar te maken zonder een tweede tabstop toe te voegen: een
 *   label-klik activeert het gekoppelde `<button>` zonder zelf focusbaar te zijn).
 */
export default function Toggle({ checked, onChange, label, id, className = '' }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center ${className}`}
    >
      <span
        className={`flex h-[26px] w-11 items-center rounded-full p-[3px] transition-colors ${
          checked ? 'bg-maasgroen justify-end' : 'bg-zand-rand justify-start'
        }`}
      >
        <span className="h-5 w-5 rounded-full bg-perkament" />
      </span>
    </button>
  )
}
