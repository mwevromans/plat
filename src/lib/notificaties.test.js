import { describe, it, expect, vi, afterEach } from 'vitest'
import { stuurNotificatie } from './notificaties'

describe('stuurNotificatie', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('slikt fetch-fouten stil: resolvet zonder te throwen', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('netwerkfout')))

    await expect(stuurNotificatie('nieuwe_aanvraag', 'aanvraag-1')).resolves.toBeUndefined()
  })

  it('post naar /api/notificatie met type en aanvraagId', () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)

    stuurNotificatie('aanvraag_vertaald', 'aanvraag-2')

    expect(fetchMock).toHaveBeenCalledWith('/api/notificatie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'aanvraag_vertaald', aanvraagId: 'aanvraag-2' }),
    })
  })
})
