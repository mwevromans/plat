import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import MaasLijn from './MaasLijn'

describe('MaasLijn', () => {
  it('rendert het exacte golfpad uit het design-handoff', () => {
    const { container } = render(<MaasLijn />)
    const path = container.querySelector('path')
    expect(path.getAttribute('d')).toBe(
      'M0 9 C 30 1, 55 14, 85 7 S 140 1, 170 8 S 230 14, 260 5 S 290 4, 300 8',
    )
    expect(path.getAttribute('stroke')).toBe('currentColor')
  })

  it('is decoratief (aria-hidden) zodat schermlezers het niet voorlezen', () => {
    const { container } = render(<MaasLijn />)
    expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true')
  })

  it('geeft de className door aan het svg-element', () => {
    const { container } = render(<MaasLijn className="w-24 h-2 text-klei" />)
    expect(container.querySelector('svg').getAttribute('class')).toBe('w-24 h-2 text-klei')
  })
})
