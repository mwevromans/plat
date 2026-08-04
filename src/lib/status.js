/** Nederlandse labels per aanvraagstatus. */
export const STATUS_LABELS = {
  pending: 'In behandeling',
  translated: 'Vertaald',
  rejected: 'Afgewezen',
  approved: 'Goedgekeurd',
}

/** Leesbaar label voor een status; onbekende status geeft de status zelf terug. */
export const statusLabel = (status) => STATUS_LABELS[status] ?? status

/** Badge-kleuren (bg/tekst/dot) per status, exact volgens de design-tokens. */
const STATUS_KLEUREN = {
  pending: { bg: 'bg-klei-zacht', tekst: 'text-[#8A5218]', dot: 'bg-klei' },
  translated: { bg: 'bg-maasgroen-zacht', tekst: 'text-maasgroen-donker', dot: 'bg-maasgroen' },
  approved: { bg: 'bg-maasgroen-zacht', tekst: 'text-maasgroen-donker', dot: 'bg-maasgroen' },
  rejected: { bg: 'bg-afgewezen-zacht', tekst: 'text-afgewezen-tekst', dot: 'bg-afgewezen' },
  'ai-concept': { bg: 'bg-concept-zacht', tekst: 'text-concept-tekst', dot: 'bg-concept' },
}

const ONBEKEND_KLEUR = { bg: 'bg-zand', tekst: 'text-inkt-mild', dot: 'bg-steen' }

/** Tailwind-kleurklassen ({ bg, tekst, dot }) voor een statusbadge; valt terug op neutrale kleuren. */
export const statusKleur = (status) => STATUS_KLEUREN[status] ?? ONBEKEND_KLEUR
