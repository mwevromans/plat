import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const { createClientMock } = vi.hoisted(() => ({ createClientMock: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({ createClient: createClientMock }))

const handler = (await import('./notificatie')).default

/** Minimale res-stub in Vercel-stijl: status().json() en de laatste waarden uitleesbaar. */
function maakRes() {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      res.statusCode = code
      return res
    },
    json(body) {
      res.body = body
      return res
    },
  }
  return res
}

function maakReq({ type, aanvraagId, token = 'geldig-token' } = {}) {
  return {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: { type, aanvraagId },
  }
}

/**
 * Supabase-stub voor de handler: per tabel het antwoord van single()/maybeSingle()
 * configureerbaar; auth.getUser en auth.admin.getUserById idem.
 */
function maakSupabase({ user = { id: 'gebruiker-1' }, tabellen = {}, emails = {} } = {}) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue(user ? { data: { user }, error: null } : { data: { user: null }, error: { message: 'ongeldig' } }),
      admin: {
        getUserById: vi.fn((id) =>
          Promise.resolve({ data: { user: emails[id] ? { email: emails[id] } : null } })
        ),
      },
    },
    from: vi.fn((tabel) => {
      const antwoord = tabellen[tabel] ?? { data: null, error: null }
      const builder = {
        select: () => builder,
        eq: () => builder,
        single: () => Promise.resolve(antwoord),
        maybeSingle: () => Promise.resolve(antwoord),
        then: (resolve) => resolve(antwoord),
      }
      return builder
    }),
  }
}

describe('api/notificatie handler', () => {
  let fetchMock

  beforeEach(() => {
    process.env.SUPABASE_URL = 'https://test.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key'
    process.env.RESEND_API_KEY = 'resend-key'
    fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    createClientMock.mockReset()
    delete process.env.RESEND_API_KEY
  })

  it('weigert een onbekend type met 400', async () => {
    const res = maakRes()
    await handler(maakReq({ type: 'bestaat_niet', aanvraagId: 'a1' }), res)
    expect(res.statusCode).toBe(400)
  })

  it('weigert zonder Authorization-header met 401', async () => {
    const res = maakRes()
    await handler(maakReq({ type: 'dialect_goedgekeurd', aanvraagId: 'a1', token: null }), res)
    expect(res.statusCode).toBe(401)
  })

  describe('dialect_goedgekeurd', () => {
    const aanvraag = {
      id: 'da1',
      requester_id: 'aanvrager-1',
      status: 'approved',
      name: 'Venloos',
      dialects: { name: 'Venloos', slug: 'venloos' },
    }

    it('weigert een niet-platform-admin met 403', async () => {
      createClientMock.mockReturnValue(
        maakSupabase({
          tabellen: {
            dialect_requests: { data: aanvraag, error: null },
            platform_admins: { data: null, error: null },
          },
        })
      )
      const res = maakRes()
      await handler(maakReq({ type: 'dialect_goedgekeurd', aanvraagId: 'da1' }), res)
      expect(res.statusCode).toBe(403)
    })

    it('weigert met 409 als de aanvraag niet approved is', async () => {
      createClientMock.mockReturnValue(
        maakSupabase({
          tabellen: {
            dialect_requests: { data: { ...aanvraag, status: 'pending' }, error: null },
            platform_admins: { data: { user_id: 'gebruiker-1' }, error: null },
          },
        })
      )
      const res = maakRes()
      await handler(maakReq({ type: 'dialect_goedgekeurd', aanvraagId: 'da1' }), res)
      expect(res.statusCode).toBe(409)
    })

    it('mailt de aanvrager met dialectnaam en beheer-link', async () => {
      createClientMock.mockReturnValue(
        maakSupabase({
          tabellen: {
            dialect_requests: { data: aanvraag, error: null },
            platform_admins: { data: { user_id: 'gebruiker-1' }, error: null },
          },
          emails: { 'aanvrager-1': 'ellen@example.com' },
        })
      )
      const res = maakRes()
      await handler(maakReq({ type: 'dialect_goedgekeurd', aanvraagId: 'da1' }), res)

      expect(res.statusCode).toBe(200)
      expect(res.body).toEqual({ verstuurd: 1 })
      expect(fetchMock).toHaveBeenCalledTimes(1)
      const [url, opties] = fetchMock.mock.calls[0]
      expect(url).toBe('https://api.resend.com/emails')
      const mail = JSON.parse(opties.body)
      expect(mail.to).toEqual(['ellen@example.com'])
      expect(mail.subject).toContain('Venloos')
      expect(mail.text).toContain('/venloos/beheer')
    })

    it('slaat versturen over zonder RESEND_API_KEY maar antwoordt 200', async () => {
      delete process.env.RESEND_API_KEY
      createClientMock.mockReturnValue(
        maakSupabase({
          tabellen: {
            dialect_requests: { data: aanvraag, error: null },
            platform_admins: { data: { user_id: 'gebruiker-1' }, error: null },
          },
          emails: { 'aanvrager-1': 'ellen@example.com' },
        })
      )
      const res = maakRes()
      await handler(maakReq({ type: 'dialect_goedgekeurd', aanvraagId: 'da1' }), res)
      expect(res.statusCode).toBe(200)
      expect(res.body.verstuurd).toBe(0)
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })

  it('regressie: aanvraag_vertaald mailt de aanvrager nog steeds', async () => {
    createClientMock.mockReturnValue(
      maakSupabase({
        tabellen: {
          translation_requests: {
            data: {
              id: 'tr1',
              dialect_id: 'd1',
              requester_id: 'aanvrager-1',
              source_text: 'Wat is dit?',
              translated_text: 'Waat is dit?',
              status: 'translated',
              dialects: { name: 'Kessels', slug: 'kessels' },
            },
            error: null,
          },
          dialect_admins: { data: { user_id: 'gebruiker-1' }, error: null },
          platform_admins: { data: null, error: null },
        },
        emails: { 'aanvrager-1': 'aanvrager@example.com' },
      })
    )
    const res = maakRes()
    await handler(maakReq({ type: 'aanvraag_vertaald', aanvraagId: 'tr1' }), res)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ verstuurd: 1 })
    const mail = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(mail.to).toEqual(['aanvrager@example.com'])
  })
})
