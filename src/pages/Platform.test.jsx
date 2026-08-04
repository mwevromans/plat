import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import Platform from './Platform'

const { keurGoedMock, stuurNotificatieMock } = vi.hoisted(() => ({
  keurGoedMock: vi.fn(),
  stuurNotificatieMock: vi.fn(),
}))

vi.mock('../components/PlatformGuard', () => ({ default: ({ children }) => children }))
vi.mock('../lib/platform', () => ({
  getDialectAanvragen: vi.fn().mockResolvedValue({ data: [] }),
  getAlleDialecten: vi.fn().mockResolvedValue({ data: [] }),
  keurDialectAanvraagGoed: keurGoedMock,
  wijsDialectAanvraagAf: vi.fn(),
}))
vi.mock('../lib/notificaties', () => ({ stuurNotificatie: stuurNotificatieMock }))

const AANVRAAG = {
  id: 'da1',
  created_at: '2026-08-01',
  name: 'Venloos',
  region: 'Venlo',
  motivation: 'Mooi dialect',
  requester_id: 'u1',
}

describe('Platform — goedkeuren', () => {
  afterEach(() => {
    cleanup()
    keurGoedMock.mockReset()
    stuurNotificatieMock.mockReset()
  })

  it('stuurt na geslaagd goedkeuren de notificatie dialect_goedgekeurd', async () => {
    const { getDialectAanvragen } = await import('../lib/platform')
    getDialectAanvragen.mockResolvedValue({ data: [AANVRAAG] })
    keurGoedMock.mockResolvedValue({ data: [{ id: 'da1' }], error: null })

    render(<Platform />)
    fireEvent.click(await screen.findByText('Goedkeuren'))

    await waitFor(() => expect(stuurNotificatieMock).toHaveBeenCalledWith('dialect_goedgekeurd', 'da1'))
  })

  it('stuurt géén notificatie als goedkeuren faalt', async () => {
    const { getDialectAanvragen } = await import('../lib/platform')
    getDialectAanvragen.mockResolvedValue({ data: [AANVRAAG] })
    keurGoedMock.mockResolvedValue({ error: { message: 'mislukt' } })

    render(<Platform />)
    fireEvent.click(await screen.findByText('Goedkeuren'))

    await screen.findByText('mislukt')
    expect(stuurNotificatieMock).not.toHaveBeenCalled()
  })
})
