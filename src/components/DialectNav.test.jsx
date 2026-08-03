import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DialectNav from './DialectNav'

const { useAuthMock, useDialectMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useDialectMock: vi.fn(),
}))

vi.mock('../context/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../context/useDialect', () => ({ useDialect: useDialectMock }))

describe('DialectNav', () => {
  beforeEach(() => {
    useDialectMock.mockReturnValue({ dialect: { id: 'd1', slug: 'kessels', name: 'Kessels' } })
  })

  afterEach(() => {
    cleanup()
  })

  it('toont de gewone tabs, maar geen Beheer-tab zonder beheerrechten', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: () => false })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    expect(screen.getByText('Woordenboek')).toBeTruthy()
    expect(screen.queryByText('Beheer')).toBeNull()
  })

  it('toont de Beheer-tab als dit dialect in beheerderVan zit', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: (dialectId) => dialectId === 'd1' })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    expect(screen.getByText('Beheer')).toBeTruthy()
  })

  it('toont de Beheer-tab voor een platform-admin', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: () => true })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    expect(screen.getByText('Beheer')).toBeTruthy()
  })
})
