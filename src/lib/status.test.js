import { describe, it, expect } from 'vitest'
import { STATUS_LABELS, statusLabel, statusKleur } from './status'

describe('statusLabel', () => {
  it('geeft het Nederlandse label per status', () => {
    expect(statusLabel('pending')).toBe('In behandeling')
    expect(statusLabel('translated')).toBe('Vertaald')
    expect(statusLabel('rejected')).toBe('Afgewezen')
  })

  it('geeft de status zelf terug bij een onbekende status', () => {
    expect(statusLabel('wat-dan-ook')).toBe('wat-dan-ook')
  })

  it('bevat exact de drie statussen in STATUS_LABELS', () => {
    expect(STATUS_LABELS).toEqual({
      pending: 'In behandeling',
      translated: 'Vertaald',
      rejected: 'Afgewezen',
    })
  })
})

describe('statusKleur', () => {
  it('geeft amber-klassen voor pending', () => {
    expect(statusKleur('pending')).toMatch(/amber/)
  })

  it('geeft emerald-klassen voor translated', () => {
    expect(statusKleur('translated')).toMatch(/emerald/)
  })

  it('geeft rode klassen voor rejected', () => {
    expect(statusKleur('rejected')).toMatch(/red/)
  })
})
