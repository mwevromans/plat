/**
 * Het woordmerk "Plat!": "Plat" in Petrona 700, het uitroepteken in klei en
 * licht gekanteld (de bocht in de rivier). Gebruik `licht` op een maasgroen-
 * vlak (header, hero, splash) zodat tekst en uitroepteken genoeg contrast houden.
 *
 * @param {{ licht?: boolean, className?: string }} props
 */
export default function Woordmerk({ licht = false, className = '' }) {
  return (
    <span className={`font-display font-bold ${licht ? 'text-perkament' : 'text-inkt'} ${className}`}>
      Plat
      <span className={`inline-block rotate-[4deg] ${licht ? 'text-klei-licht' : 'text-klei'}`}>!</span>
    </span>
  )
}
