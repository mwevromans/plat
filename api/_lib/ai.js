// Pure helpers voor het AI-draft-endpoint. Geen I/O — unit-testbaar (fase 3, B3.3).

/** Prijzen per miljoen tokens in USD (input, output); onbekend model → null-kosten. */
export const PRIJZEN_PER_MILJOEN = {
  'claude-opus-5': [5, 25],
  'claude-sonnet-5': [3, 15],
  'claude-haiku-4-5': [1, 5],
}

/** Kosten in USD voor een aanroep; null als het model niet in de prijstabel staat. */
export function berekenKosten(model, tokensIn, tokensOut) {
  const prijs = PRIJZEN_PER_MILJOEN[model]
  if (!prijs || tokensIn == null || tokensOut == null) return null
  return (tokensIn * prijs[0] + tokensOut * prijs[1]) / 1_000_000
}

/** Bouwt de gebruikersprompt uit woordenboek-items, voorbeeldparen en de aanvraag (spec §6). */
export function bouwPrompt({ dialectNaam, woorden, voorbeelden, bronTekst, context }) {
  const delen = [
    `Vertaal de volgende Nederlandse tekst naar het ${dialectNaam} (een Limburgs dialect).`,
    'Gebruik uitsluitend het woordenboek en de voorbeeldvertalingen hieronder als bron voor spelling en woordkeuze.',
    'Antwoord met ALLEEN de vertaling, zonder toelichting.',
  ]
  if (woorden.length > 0) {
    delen.push('\n## Woordenboek (dialectwoord — Nederlandse betekenis)')
    for (const w of woorden) {
      delen.push(`- ${w.dialect_word} — ${w.dutch_meaning}${w.example_sentence ? ` (voorbeeld: ${w.example_sentence})` : ''}`)
    }
  }
  if (voorbeelden.length > 0) {
    delen.push('\n## Eerdere goedgekeurde vertalingen (Nederlands → dialect)')
    for (const v of voorbeelden) {
      delen.push(`- "${v.source_text}" → "${v.translated_text}"`)
    }
  }
  delen.push('\n## Te vertalen tekst')
  delen.push(bronTekst)
  if (context) delen.push(`\n(Context van de aanvrager: ${context})`)
  return delen.join('\n')
}

/** Zoektermen voor de woordenboek-match: unieke woorden van 3+ tekens uit de brontekst. */
export function maakZoektermen(bronTekst) {
  const woorden = (bronTekst ?? '').toLowerCase().match(/[a-zà-ž]{3,}/gi) ?? []
  return [...new Set(woorden)].slice(0, 12)
}
