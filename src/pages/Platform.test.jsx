import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react'
import Platform from './Platform'

const { keurGoedMock, wijsAfMock, stuurNotificatieMock } = vi.hoisted(() => ({
  keurGoedMock: vi.fn(),
  wijsAfMock: vi.fn(),
  stuurNotificatieMock: vi.fn(),
}))

vi.mock('../components/PlatformGuard', () => ({ default: ({ children }) => children }))
vi.mock('../lib/platform', () => ({
  getDialectAanvragen: vi.fn().mockResolvedValue({ data: [] }),
  getAlleDialecten: vi.fn().mockResolvedValue({ data: [] }),
  keurDialectAanvraagGoed: keurGoedMock,
  wijsDialectAanvraagAf: wijsAfMock,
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
    wijsAfMock.mockReset()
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

  it('wijst af via de modal met de getypte reden (geen window.prompt)', async () => {
    const { getDialectAanvragen } = await import('../lib/platform')
    getDialectAanvragen.mockResolvedValue({ data: [AANVRAAG] })
    wijsAfMock.mockResolvedValue({ data: [{ id: 'da1' }], error: null })

    render(<Platform />)
    fireEvent.click(await screen.findByText('Afwijzen'))

    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'te vaag' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Afwijzen' }))

    await waitFor(() => expect(wijsAfMock).toHaveBeenCalledWith('da1', 'te vaag'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('annuleren in de modal wijst niets af', async () => {
    const { getDialectAanvragen } = await import('../lib/platform')
    getDialectAanvragen.mockResolvedValue({ data: [AANVRAAG] })

    render(<Platform />)
    fireEvent.click(await screen.findByText('Afwijzen'))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Annuleren' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(wijsAfMock).not.toHaveBeenCalled()
  })
})
