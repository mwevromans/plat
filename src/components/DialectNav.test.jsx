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

  it('toont de gewone tabs (mobiele tabbar én desktoprij), maar geen Beheer-tab zonder beheerrechten', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: () => false, isPlatformAdmin: false })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    // Woordenboek staat zowel in de mobiele tabbar als in de desktop-navigatierij.
    expect(screen.getAllByText('Woordenboek')).toHaveLength(2)
    expect(screen.queryByText('Beheer')).toBeNull()
  })

  it('toont de Beheer-tab als dit dialect in beheerderVan zit, uitsluitend op desktop', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: (dialectId) => dialectId === 'd1', isPlatformAdmin: false })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    expect(screen.getAllByText('Beheer')).toHaveLength(1)
  })

  it('toont de Beheer-tab voor een platform-admin, uitsluitend op desktop', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: () => true, isPlatformAdmin: true })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    expect(screen.getAllByText('Beheer')).toHaveLength(1)
  })

  it('heeft in de mobiele tabbar een Mijn-tab die naar /mijn-aanvragen linkt, buiten de dialect-route', () => {
    useAuthMock.mockReturnValue({ isBeheerderVan: () => false, isPlatformAdmin: false })
    render(<MemoryRouter><DialectNav /></MemoryRouter>)

    const mijnTab = screen.getByRole('link', { name: 'Mijn' })
    expect(mijnTab.getAttribute('href')).toBe('/mijn-aanvragen')
  })
})
