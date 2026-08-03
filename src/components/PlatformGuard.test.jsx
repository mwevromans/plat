import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import PlatformGuard from './PlatformGuard'

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }))

vi.mock('../context/useAuth', () => ({ useAuth: useAuthMock }))

describe('PlatformGuard', () => {
  afterEach(() => {
    cleanup()
  })

  it('toont Laden zolang de auth-status nog laadt', () => {
    useAuthMock.mockReturnValue({ laden: true, isPlatformAdmin: false })
    render(<PlatformGuard><p>Geheim</p></PlatformGuard>)

    expect(screen.getByText('Laden…')).toBeTruthy()
    expect(screen.queryByText('Geheim')).toBeNull()
  })

  it('toont een melding zonder platformbeheerrechten', () => {
    useAuthMock.mockReturnValue({ laden: false, rechtenLaden: false, isPlatformAdmin: false })
    render(<PlatformGuard><p>Geheim</p></PlatformGuard>)

    expect(screen.getByText('Je bent geen platformbeheerder.')).toBeTruthy()
    expect(screen.queryByText('Geheim')).toBeNull()
  })

  it('toont de children met platformbeheerrechten', () => {
    useAuthMock.mockReturnValue({ laden: false, rechtenLaden: false, isPlatformAdmin: true })
    render(<PlatformGuard><p>Geheim</p></PlatformGuard>)

    expect(screen.getByText('Geheim')).toBeTruthy()
  })

  it('toont Laden zolang de rechten nog laden, en pas daarna de children als platformbeheerder (geen afwijzingsflash)', () => {
    useAuthMock.mockReturnValue({ laden: false, rechtenLaden: true, isPlatformAdmin: false })
    const { rerender } = render(<PlatformGuard><p>Geheim</p></PlatformGuard>)

    expect(screen.getByText('Laden…')).toBeTruthy()
    expect(screen.queryByText('Je bent geen platformbeheerder.')).toBeNull()
    expect(screen.queryByText('Geheim')).toBeNull()

    useAuthMock.mockReturnValue({ laden: false, rechtenLaden: false, isPlatformAdmin: true })
    rerender(<PlatformGuard><p>Geheim</p></PlatformGuard>)

    expect(screen.getByText('Geheim')).toBeTruthy()
    expect(screen.queryByText('Je bent geen platformbeheerder.')).toBeNull()
  })
})
