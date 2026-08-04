import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react'
import WachtrijTab from './WachtrijTab'

const { useAuthMock, useDialectMock, getWachtrijMock, wijsAfMock, stuurNotificatieMock, vraagAiConceptMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useDialectMock: vi.fn(),
  getWachtrijMock: vi.fn(),
  wijsAfMock: vi.fn(),
  stuurNotificatieMock: vi.fn(),
  vraagAiConceptMock: vi.fn(),
}))

vi.mock('../../context/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../../context/useDialect', () => ({ useDialect: useDialectMock }))
vi.mock('../../lib/beheer', () => ({
  getWachtrij: getWachtrijMock,
  vertaalAanvraag: vi.fn(),
  wijsAanvraagAf: wijsAfMock,
}))
vi.mock('../../lib/notificaties', () => ({ stuurNotificatie: stuurNotificatieMock }))
vi.mock('../../lib/ai', () => ({ vraagAiConcept: vraagAiConceptMock }))

const AANVRAAG = { id: 'a1', created_at: '2026-01-01', is_public: true, source_text: 'hallo', context_note: null }

describe('WachtrijTab', () => {
  afterEach(() => {
    cleanup()
    getWachtrijMock.mockReset()
    wijsAfMock.mockReset()
    stuurNotificatieMock.mockReset()
    vraagAiConceptMock.mockReset()
  })

  it('wijst af via de modal met de getypte reden en stuurt de notificatie', async () => {
    useAuthMock.mockReturnValue({ user: { id: 'u1' } })
    useDialectMock.mockReturnValue({ dialect: { id: 'd1', ai_enabled: false } })
    getWachtrijMock.mockResolvedValue({ data: [AANVRAAG] })
    wijsAfMock.mockResolvedValue({ error: null })

    render(<WachtrijTab dialectId="d1" />)
    await screen.findAllByText('hallo')

    fireEvent.click(screen.getByRole('button', { name: 'Afwijzen' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'geen dialect' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Afwijzen' }))

    await waitFor(() => expect(wijsAfMock).toHaveBeenCalledWith('a1', 'geen dialect'))
    expect(stuurNotificatieMock).toHaveBeenCalledWith('aanvraag_afgewezen', 'a1')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('AI-concept vult het conceptveld en zet "Gebruiken als leermateriaal" automatisch uit (B3.8)', async () => {
    useAuthMock.mockReturnValue({ user: { id: 'u1' } })
    useDialectMock.mockReturnValue({ dialect: { id: 'd1', ai_enabled: true } })
    getWachtrijMock.mockResolvedValue({ data: [AANVRAAG] })
    vraagAiConceptMock.mockResolvedValue({ draft: 'AI-concepttekst', model: 'claude-opus-5', kostenUsd: 0.01 })

    render(<WachtrijTab dialectId="d1" />)
    await screen.findAllByText('hallo') // kaart + detailpaneel tonen de bronzin allebei

    const vinkje = screen.getByRole('switch')
    expect(vinkje.getAttribute('aria-checked')).toBe('true')

    fireEvent.click(screen.getByText('AI-concept'))

    await waitFor(() => expect(screen.getByRole('textbox').value).toBe('AI-concepttekst'))
    expect(vinkje.getAttribute('aria-checked')).toBe('false')
  })
})
