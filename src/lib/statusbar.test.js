import { describe, it, expect, afterEach, vi } from 'vitest'

describe('statusbar', () => {
  afterEach(() => {
    delete window.Capacitor
    vi.resetModules()
    vi.doUnmock('@capacitor/status-bar')
  })

  it('is een no-op in de browser (geen window.Capacitor)', async () => {
    vi.resetModules()
    const { stelStatusBalkIn } = await import('./statusbar')
    await expect(stelStatusBalkIn()).resolves.toBeUndefined()
  })

  it('zet Style.Light binnen de Capacitor-schil (donkere tekst op perkament)', async () => {
    window.Capacitor = { isNativePlatform: () => true }
    const setStyle = vi.fn()
    vi.doMock('@capacitor/status-bar', () => ({
      StatusBar: { setStyle },
      Style: { Light: 'LIGHT', Dark: 'DARK', Default: 'DEFAULT' },
    }))
    vi.resetModules()
    const { stelStatusBalkIn } = await import('./statusbar')
    await stelStatusBalkIn()
    expect(setStyle).toHaveBeenCalledWith({ style: 'LIGHT' })
  })
})
