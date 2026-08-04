import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react'
import InzendingenTab from './InzendingenTab'

const { getInzendingenMock, wijsAfMock } = vi.hoisted(() => ({
  getInzendingenMock: vi.fn(),
  wijsAfMock: vi.fn(),
}))

vi.mock('../../lib/beheer', () => ({
  getInzendingen: getInzendingenMock,
  keurInzendingGoed: vi.fn(),
  wijsInzendingAf: wijsAfMock,
}))

const INZENDING = { id: 'i1', created_at: '2026-01-01', original_word: 'kiek', dutch_meaning: 'kijk' }

describe('InzendingenTab — afwijzen', () => {
  afterEach(() => {
    cleanup()
    getInzendingenMock.mockReset()
    wijsAfMock.mockReset()
  })

  it('wijst af via de modal met de getypte reden (geen window.prompt)', async () => {
    getInzendingenMock.mockResolvedValue({ data: [INZENDING] })
    wijsAfMock.mockResolvedValue({ error: null })

    render(<InzendingenTab dialectId="d1" />)
    await screen.findByText('kiek')

    fireEvent.click(screen.getByRole('button', { name: 'Afwijzen' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'staat er al in' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Afwijzen' }))

    await waitFor(() => expect(wijsAfMock).toHaveBeenCalledWith('i1', 'staat er al in'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
