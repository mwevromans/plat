import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Knop from './Knop'

afterEach(() => {
  cleanup()
})

describe('Knop', () => {
  it('rendert standaard als primaire button van minimaal 48px hoog', () => {
    render(<Knop>Versturen</Knop>)
    const knop = screen.getByRole('button', { name: 'Versturen' })
    expect(knop.tagName).toBe('BUTTON')
    expect(knop.className).toMatch(/bg-maasgroen\b/)
    expect(knop.className).toMatch(/min-h-\[48px\]/)
  })

  it('gebruikt secundaire klassen bij variant="secundair"', () => {
    render(<Knop variant="secundair">Annuleren</Knop>)
    expect(screen.getByRole('button').className).toMatch(/border-maasgroen/)
  })

  it('gebruikt een min-hoogte van 56px bij groot', () => {
    render(<Knop groot>Versturen</Knop>)
    expect(screen.getByRole('button').className).toMatch(/min-h-\[56px\]/)
  })

  it('rendert als react-router Link bij as="Link", zonder de variant-styling te verliezen', () => {
    render(
      <MemoryRouter>
        <Knop as="Link" to="/mijn-aanvragen">
          Bekijk
        </Knop>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Bekijk' })
    expect(link.getAttribute('href')).toBe('/mijn-aanvragen')
    expect(link.className).toMatch(/bg-maasgroen\b/)
  })

  it('roept onClick aan bij een klik', () => {
    const onClick = vi.fn()
    render(<Knop onClick={onClick}>Klik</Knop>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
