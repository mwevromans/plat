/** Normaliseert een e-mailadres voor login: trim + lowercase. */
export function normaliseerEmail(tekst) {
  return (tekst ?? '').trim().toLowerCase()
}
