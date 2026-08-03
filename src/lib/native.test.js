import { describe, it, expect, afterEach, vi } from 'vitest'

describe('native', () => {
  afterEach(() => {
    delete window.Capacitor
    vi.resetModules()
  })

  it('isNative is false in de browser (geen window.Capacitor)', async () => {
    vi.resetModules()
    const { isNative } = await import('./native')
    expect(isNative).toBe(false)
  })

  it('isNative is true binnen de Capacitor-schil', async () => {
    window.Capacitor = { isNativePlatform: () => true }
    vi.resetModules()
    const { isNative } = await import('./native')
    expect(isNative).toBe(true)
  })

  describe('authRedirect', () => {
    it('web zonder pad: origin met trailing slash', async () => {
      vi.resetModules()
      const { authRedirect } = await import('./native')
      expect(authRedirect()).toBe(`${window.location.origin}/`)
    })

    it('web met pad: origin/pad', async () => {
      vi.resetModules()
      const { authRedirect } = await import('./native')
      expect(authRedirect('mijn-aanvragen')).toBe(`${window.location.origin}/mijn-aanvragen`)
    })

    it('native zonder pad: deep-link naar login-callback zonder next-pad', async () => {
      window.Capacitor = { isNativePlatform: () => true }
      vi.resetModules()
      const { authRedirect } = await import('./native')
      expect(authRedirect()).toBe('nl.vroompies.plat://login-callback?next=/')
    })

    it('native met pad: deep-link met next-pad', async () => {
      window.Capacitor = { isNativePlatform: () => true }
      vi.resetModules()
      const { authRedirect } = await import('./native')
      expect(authRedirect('mijn-aanvragen')).toBe('nl.vroompies.plat://login-callback?next=/mijn-aanvragen')
    })
  })
})
