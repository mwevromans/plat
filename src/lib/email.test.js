import { describe, it, expect } from 'vitest'
import { normaliseerEmail } from './email'

describe('normaliseerEmail', () => {
  it('trimt spaties en maakt lowercase', () => {
    expect(normaliseerEmail('  Ellen@Voorbeeld.NL ')).toBe('ellen@voorbeeld.nl')
  })

  it('geeft lege string terug voor null/undefined', () => {
    expect(normaliseerEmail(null)).toBe('')
    expect(normaliseerEmail(undefined)).toBe('')
  })
})
