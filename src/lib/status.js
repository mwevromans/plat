/** Nederlandse labels per aanvraagstatus. */
export const STATUS_LABELS = {
  pending: 'In behandeling',
  translated: 'Vertaald',
  rejected: 'Afgewezen',
  approved: 'Goedgekeurd',
}

/** Leesbaar label voor een status; onbekende status geeft de status zelf terug. */
export const statusLabel = (status) => STATUS_LABELS[status] ?? status

/** Tailwind-kleurklassen voor een statusbadge. */
export const statusKleur = (status) => {
  switch (status) {
    case 'pending':
      return 'bg-amber-100 text-amber-800'
    case 'translated':
    case 'approved':
      return 'bg-emerald-100 text-emerald-800'
    case 'rejected':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}
