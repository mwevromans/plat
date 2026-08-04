import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import Toggle from './Toggle'

afterEach(() => {
  cleanup()
})

describe('Toggle', () => {
  it('heeft role="switch" en aria-checked volgens de checked-prop', () => {
    render(<Toggle checked={false} onChange={() => {}} label="Publiek" />)
    const toggle = screen.getByRole('switch', { name: 'Publiek' })
    expect(toggle.getAttribute('aria-checked')).toBe('false')
  })

  it('toont aria-checked="true" en maasgroen als hij aan staat', () => {
    render(<Toggle checked={true} onChange={() => {}} label="Publiek" />)
    const toggle = screen.getByRole('switch')
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    expect(toggle.innerHTML).toMatch(/bg-maasgroen\b/)
  })

  it('roept onChange aan met de omgekeerde waarde bij een klik', () => {
    const onChange = vi.fn()
    render(<Toggle checked={false} onChange={onChange} label="Publiek" />)
    fireEvent.click(screen.getByRole('switch'))
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('heeft een touch-target van minimaal 44px', () => {
    render(<Toggle checked={false} onChange={() => {}} label="Publiek" />)
    const toggle = screen.getByRole('switch')
    expect(toggle.className).toMatch(/min-h-11/)
    expect(toggle.className).toMatch(/min-w-11/)
  })
})
