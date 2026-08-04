import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import AfwijsModal from './AfwijsModal'

describe('AfwijsModal', () => {
  afterEach(cleanup)

  it('rendert een dialog met titel en focust het redenveld', () => {
    render(<AfwijsModal onBevestig={vi.fn()} onSluit={vi.fn()} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(screen.getByText('Reden voor afwijzing')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('textbox'))
  })

  it('geeft de getypte reden (getrimd) door aan onBevestig', () => {
    const onBevestig = vi.fn()
    render(<AfwijsModal onBevestig={onBevestig} onSluit={vi.fn()} />)

    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  te weinig context  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Afwijzen' }))

    expect(onBevestig).toHaveBeenCalledWith('te weinig context')
  })

  it('sluit via Annuleren zonder onBevestig aan te roepen', () => {
    const onBevestig = vi.fn()
    const onSluit = vi.fn()
    render(<AfwijsModal onBevestig={onBevestig} onSluit={onSluit} />)

    fireEvent.click(screen.getByRole('button', { name: 'Annuleren' }))

    expect(onSluit).toHaveBeenCalled()
    expect(onBevestig).not.toHaveBeenCalled()
  })

  it('sluit op Escape', () => {
    const onSluit = vi.fn()
    render(<AfwijsModal onBevestig={vi.fn()} onSluit={onSluit} />)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onSluit).toHaveBeenCalled()
  })
})
