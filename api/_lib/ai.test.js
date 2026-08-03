import { describe, it, expect } from 'vitest'
import { berekenKosten, bouwPrompt, maakZoektermen } from './ai'

describe('berekenKosten', () => {
  it('rekent de kosten correct voor een bekend model', () => {
    expect(berekenKosten('claude-opus-5', 1000, 500)).toBeCloseTo(0.0175)
  })

  it('geeft null voor een onbekend model', () => {
    expect(berekenKosten('onbekend-model', 1000, 500)).toBeNull()
  })

  it('geeft null als tokensIn ontbreekt', () => {
    expect(berekenKosten('claude-opus-5', null, 500)).toBeNull()
  })

  it('geeft null als tokensOut ontbreekt', () => {
    expect(berekenKosten('claude-opus-5', 1000, null)).toBeNull()
  })
})

describe('maakZoektermen', () => {
  it('haalt unieke woorden van 3+ tekens uit de tekst', () => {
    expect(maakZoektermen('De hond en de kat lopen door de tuin')).toEqual([
      'hond', 'kat', 'lopen', 'door', 'tuin',
    ])
  })

  it('dedupliceert woorden', () => {
    expect(maakZoektermen('hond hond hond kat')).toEqual(['hond', 'kat'])
  })

  it('laat woorden korter dan 3 tekens weg', () => {
    expect(maakZoektermen('ik ga op de fiets')).toEqual(['fiets'])
  })

  it('beperkt het resultaat tot 12 zoektermen', () => {
    const alfabet = 'abcdefghijklmnopqrst'.split('')
    const woorden = alfabet.map((letter) => letter.repeat(3))
    expect(maakZoektermen(woorden.join(' '))).toHaveLength(12)
  })

  it('geeft een lege array voor lege of ontbrekende input', () => {
    expect(maakZoektermen('')).toEqual([])
    expect(maakZoektermen(undefined)).toEqual([])
    expect(maakZoektermen(null)).toEqual([])
  })
})

describe('bouwPrompt', () => {
  it('bevat de dialectnaam en de brontekst', () => {
    const prompt = bouwPrompt({
      dialectNaam: 'Sjeraards',
      woorden: [],
      voorbeelden: [],
      bronTekst: 'Goedemorgen allemaal',
      context: null,
    })
    expect(prompt).toContain('Sjeraards')
    expect(prompt).toContain('Goedemorgen allemaal')
  })

  it('bevat woordenboek-regels als er woorden zijn', () => {
    const prompt = bouwPrompt({
      dialectNaam: 'Sjeraards',
      woorden: [
        { dialect_word: 'sjoen', dutch_meaning: 'mooi', example_sentence: 'get sjoen' },
        { dialect_word: 'hoes', dutch_meaning: 'huis', example_sentence: null },
      ],
      voorbeelden: [],
      bronTekst: 'test',
      context: null,
    })
    expect(prompt).toContain('## Woordenboek (dialectwoord — Nederlandse betekenis)')
    expect(prompt).toContain('- sjoen — mooi (voorbeeld: get sjoen)')
    expect(prompt).toContain('- hoes — huis')
    expect(prompt).not.toContain('hoes — huis (voorbeeld:')
  })

  it('bevat voorbeeldparen als die er zijn', () => {
    const prompt = bouwPrompt({
      dialectNaam: 'Sjeraards',
      woorden: [],
      voorbeelden: [{ source_text: 'Goedendag', translated_text: 'Good.n daag' }],
      bronTekst: 'test',
      context: null,
    })
    expect(prompt).toContain('## Eerdere goedgekeurde vertalingen (Nederlands → dialect)')
    expect(prompt).toContain('- "Goedendag" → "Good.n daag"')
  })

  it('laat de woordenboek- en voorbeeldensecties weg zonder woorden of voorbeelden', () => {
    const prompt = bouwPrompt({
      dialectNaam: 'Sjeraards',
      woorden: [],
      voorbeelden: [],
      bronTekst: 'test',
      context: null,
    })
    expect(prompt).not.toContain('## Woordenboek')
    expect(prompt).not.toContain('## Eerdere goedgekeurde vertalingen')
  })

  it('voegt de context van de aanvrager toe als die is meegegeven', () => {
    const prompt = bouwPrompt({
      dialectNaam: 'Sjeraards',
      woorden: [],
      voorbeelden: [],
      bronTekst: 'test',
      context: 'voor een bruiloftskaart',
    })
    expect(prompt).toContain('(Context van de aanvrager: voor een bruiloftskaart)')
  })

  it('laat de contextregel weg als er geen context is', () => {
    const prompt = bouwPrompt({
      dialectNaam: 'Sjeraards',
      woorden: [],
      voorbeelden: [],
      bronTekst: 'test',
      context: null,
    })
    expect(prompt).not.toContain('Context van de aanvrager')
  })
})
