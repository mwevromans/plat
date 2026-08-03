import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import BeheerGuard from './BeheerGuard'

const { useAuthMock, useDialectMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useDialectMock: vi.fn(),
}))

vi.mock('../context/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../context/useDialect', () => ({ useDialect: useDialectMock }))

describe('BeheerGuard', () => {
  afterEach(() => {
    cleanup()
  })

  it('toont Laden zolang de auth-status nog laadt', () => {
    useDialectMock.mockReturnValue({ dialect: { id: 'd1' } })
    useAuthMock.mockReturnValue({ laden: true, isBeheerderVan: () => false })
    render(<BeheerGuard><p>Geheim</p></BeheerGuard>)

    expect(screen.getByText('Laden…')).toBeTruthy()
    expect(screen.queryByText('Geheim')).toBeNull()
  })

  it('toont een melding zonder beheerrechten', () => {
    useDialectMock.mockReturnValue({ dialect: { id: 'd1' } })
    useAuthMock.mockReturnValue({ laden: false, isBeheerderVan: () => false })
    render(<BeheerGuard><p>Geheim</p></BeheerGuard>)

    expect(screen.getByText('Je bent geen beheerder van dit dialect.')).toBeTruthy()
    expect(screen.queryByText('Geheim')).toBeNull()
  })

  it('toont de children met beheerrechten', () => {
    useDialectMock.mockReturnValue({ dialect: { id: 'd1' } })
    useAuthMock.mockReturnValue({ laden: false, isBeheerderVan: (id) => id === 'd1' })
    render(<BeheerGuard><p>Geheim</p></BeheerGuard>)

    expect(screen.getByText('Geheim')).toBeTruthy()
  })
})
