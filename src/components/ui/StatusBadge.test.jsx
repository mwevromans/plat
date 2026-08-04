import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import StatusBadge from './StatusBadge'

afterEach(() => {
  cleanup()
})

describe('StatusBadge', () => {
  it('toont het label en de klei-kleuren voor pending', () => {
    render(<StatusBadge status="pending" />)
    const badge = screen.getByText('In behandeling')
    expect(badge.className).toMatch(/bg-klei-zacht/)
    expect(badge.className).toMatch(/text-\[#8A5218\]/)
  })

  it('toont maasgroen-kleuren voor translated en approved', () => {
    render(<StatusBadge status="translated" />)
    expect(screen.getByText('Vertaald').className).toMatch(/bg-maasgroen-zacht/)

    render(<StatusBadge status="approved" />)
    expect(screen.getByText('Goedgekeurd').className).toMatch(/text-maasgroen-donker/)
  })

  it('toont afgewezen-kleuren voor rejected', () => {
    render(<StatusBadge status="rejected" />)
    expect(screen.getByText('Afgewezen').className).toMatch(/bg-afgewezen-zacht/)
  })

  it('toont het label "AI-concept" met concept-kleuren, ook al is dit geen aanvraagstatus', () => {
    render(<StatusBadge status="ai-concept" />)
    expect(screen.getByText('AI-concept').className).toMatch(/bg-concept-zacht/)
  })

  it('bevat een kleurstip die de dot-kleur uit de tabel gebruikt', () => {
    const { container } = render(<StatusBadge status="approved" />)
    expect(container.querySelector('.bg-maasgroen')).toBeTruthy()
  })
})
