import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import WachtrijTab from './WachtrijTab'

const { useAuthMock, useDialectMock, getWachtrijMock, vraagAiConceptMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useDialectMock: vi.fn(),
  getWachtrijMock: vi.fn(),
  vraagAiConceptMock: vi.fn(),
}))

vi.mock('../../context/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../../context/useDialect', () => ({ useDialect: useDialectMock }))
vi.mock('../../lib/beheer', () => ({
  getWachtrij: getWachtrijMock,
  vertaalAanvraag: vi.fn(),
  wijsAanvraagAf: vi.fn(),
}))
vi.mock('../../lib/notificaties', () => ({ stuurNotificatie: vi.fn() }))
vi.mock('../../lib/ai', () => ({ vraagAiConcept: vraagAiConceptMock }))

const AANVRAAG = { id: 'a1', created_at: '2026-01-01', is_public: true, source_text: 'hallo', context_note: null }

describe('WachtrijTab', () => {
  afterEach(() => {
    cleanup()
    getWachtrijMock.mockReset()
    vraagAiConceptMock.mockReset()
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
