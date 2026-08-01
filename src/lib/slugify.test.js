import { describe, it, expect } from 'vitest'
import { slugify } from './slugify'

describe('slugify', () => {
  it('maakt lowercase en vervangt spaties door streepjes', () => {
    expect(slugify('Sjiek Woord')).toBe('sjiek-woord')
  })

  it('verwijdert diakritieten (dialect heeft veel accenten)', () => {
    expect(slugify('kèl')).toBe('kel')
    expect(slugify('höbbe')).toBe('hobbe')
    expect(slugify("d'n aovend")).toBe('d-n-aovend')
  })

  it('klapt meerdere scheidingstekens samen en trimt streepjes', () => {
    expect(slugify('  wat -- dan?! ')).toBe('wat-dan')
  })

  it('geeft lege string voor lege invoer', () => {
    expect(slugify('')).toBe('')
    expect(slugify(null)).toBe('')
  })
})
