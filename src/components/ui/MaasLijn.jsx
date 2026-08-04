/**
 * De Maaslijn: het signatuur-golfmotief van Plat!.
 * Gebruik: onderstreping van een dialectwoord, sectie-scheider of hero-motief.
 * Kleur volgt `currentColor` — zet `text-klei` (op licht) of `text-klei-licht`
 * (op maasgroen) via `className`, bijv. `<MaasLijn className="w-24 h-2 text-klei" />`.
 *
 * @param {{ className?: string }} props
 */
export default function MaasLijn({ className = '' }) {
  return (
    <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <path
        d="M0 9 C 30 1, 55 14, 85 7 S 140 1, 170 8 S 230 14, 260 5 S 290 4, 300 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
