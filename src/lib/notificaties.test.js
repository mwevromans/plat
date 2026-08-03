import { describe, it, expect, vi, afterEach } from 'vitest'

const { getSessionMock } = vi.hoisted(() => ({ getSessionMock: vi.fn() }))
vi.mock('./supabase', () => ({ supabase: { auth: { getSession: getSessionMock } } }))

const { stuurNotificatie } = await import('./notificaties')

describe('stuurNotificatie', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    getSessionMock.mockReset()
  })

  it('slikt fetch-fouten stil: resolvet zonder te throwen', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: 'token-1' } } })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('netwerkfout')))

    await expect(stuurNotificatie('nieuwe_aanvraag', 'aanvraag-1')).resolves.toBeUndefined()
  })

  it('post naar /api/notificatie met type, aanvraagId en Authorization-header', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: 'token-2' } } })
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)

    await stuurNotificatie('aanvraag_vertaald', 'aanvraag-2')

    expect(fetchMock).toHaveBeenCalledWith('/api/notificatie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-2' },
      body: JSON.stringify({ type: 'aanvraag_vertaald', aanvraagId: 'aanvraag-2' }),
    })
  })

  it('geen sessie: geen fetch-aanroep', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null } })
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await stuurNotificatie('nieuwe_aanvraag', 'aanvraag-3')

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
