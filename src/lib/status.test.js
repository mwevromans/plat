import { describe, it, expect } from 'vitest'
import { STATUS_LABELS, statusLabel, statusKleur } from './status'

describe('statusLabel', () => {
  it('geeft het Nederlandse label per status', () => {
    expect(statusLabel('pending')).toBe('In behandeling')
    expect(statusLabel('translated')).toBe('Vertaald')
    expect(statusLabel('rejected')).toBe('Afgewezen')
    expect(statusLabel('approved')).toBe('Goedgekeurd')
  })

  it('geeft de status zelf terug bij een onbekende status', () => {
    expect(statusLabel('wat-dan-ook')).toBe('wat-dan-ook')
  })

  it('bevat exact de vier statussen in STATUS_LABELS', () => {
    expect(STATUS_LABELS).toEqual({
      pending: 'In behandeling',
      translated: 'Vertaald',
      rejected: 'Afgewezen',
      approved: 'Goedgekeurd',
    })
  })
})

describe('statusKleur', () => {
  it('geeft klei-kleuren voor pending', () => {
    expect(statusKleur('pending')).toEqual({ bg: 'bg-klei-zacht', tekst: 'text-[#8A5218]', dot: 'bg-klei' })
  })

  it('geeft maasgroen-kleuren voor translated', () => {
    expect(statusKleur('translated')).toEqual({
      bg: 'bg-maasgroen-zacht',
      tekst: 'text-maasgroen-donker',
      dot: 'bg-maasgroen',
    })
  })

  it('geeft maasgroen-kleuren voor approved', () => {
    expect(statusKleur('approved')).toEqual({
      bg: 'bg-maasgroen-zacht',
      tekst: 'text-maasgroen-donker',
      dot: 'bg-maasgroen',
    })
  })

  it('geeft afgewezen-kleuren voor rejected', () => {
    expect(statusKleur('rejected')).toEqual({
      bg: 'bg-afgewezen-zacht',
      tekst: 'text-afgewezen-tekst',
      dot: 'bg-afgewezen',
    })
  })

  it('geeft concept-kleuren voor ai-concept (alleen beheer-UI)', () => {
    expect(statusKleur('ai-concept')).toEqual({
      bg: 'bg-concept-zacht',
      tekst: 'text-concept-tekst',
      dot: 'bg-concept',
    })
  })

  it('valt terug op neutrale kleuren bij een onbekende status', () => {
    expect(statusKleur('wat-dan-ook')).toEqual({ bg: 'bg-zand', tekst: 'text-inkt-mild', dot: 'bg-steen' })
  })
})
