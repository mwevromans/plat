import { Link } from 'react-router-dom'

const BASIS =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold px-6 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed'

const VARIANTEN = {
  primair: 'bg-maasgroen text-perkament hover:bg-maasgroen-donker',
  secundair: 'border-[1.5px] border-maasgroen text-maasgroen bg-transparent hover:bg-zand',
}

const MATEN = {
  normaal: 'min-h-[48px] text-[17px]',
  groot: 'min-h-[56px] text-[18px] w-full',
}

/**
 * Gedeelde knop-styling: pil-vorm (radius 999), primair/secundair, 48px
 * (normaal) of 56px (`groot`) hoog. Rendert als `<button>`, of als
 * react-router `<Link>` via `as="Link"` (samen met `to`) voor navigatie-knoppen.
 * Overige props (onClick, type, disabled, to, ...) gaan onveranderd door.
 *
 * @param {{
 *   as?: 'button'|'Link',
 *   variant?: 'primair'|'secundair',
 *   groot?: boolean,
 *   className?: string,
 *   children: import('react').ReactNode,
 * }} props
 */
export default function Knop({ as = 'button', variant = 'primair', groot = false, className = '', children, ...props }) {
  const klasse = `${BASIS} ${VARIANTEN[variant]} ${groot ? MATEN.groot : MATEN.normaal} ${className}`
  const Component = as === 'Link' ? Link : 'button'

  return (
    <Component className={klasse} {...props}>
      {children}
    </Component>
  )
}
