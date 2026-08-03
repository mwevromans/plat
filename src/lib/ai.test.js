import { describe, it, expect, vi, afterEach } from 'vitest'

const { getSessionMock } = vi.hoisted(() => ({ getSessionMock: vi.fn() }))
vi.mock('./supabase', () => ({ supabase: { auth: { getSession: getSessionMock } } }))

const { vraagAiConcept } = await import('./ai')

describe('vraagAiConcept', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    getSessionMock.mockReset()
  })

  it('geen sessie: geeft generieke fout terug zonder fetch-aanroep', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null } })
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const resultaat = await vraagAiConcept('aanvraag-1')

    expect(fetchMock).not.toHaveBeenCalled()
    expect(resultaat).toEqual({ fout: expect.any(String) })
  })

  it('niet-ok response met foutbody: geeft { fout } uit de body terug', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: 'token-1' } } })
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({ fout: 'Geen budget meer.' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const resultaat = await vraagAiConcept('aanvraag-2')

    expect(resultaat).toEqual({ fout: 'Geen budget meer.' })
  })

  it('netwerkfout: geeft generieke { fout } terug, throwt niet', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: 'token-1' } } })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('netwerkfout')))

    await expect(vraagAiConcept('aanvraag-3')).resolves.toEqual({ fout: expect.any(String) })
  })

  it('ok: geeft draft, model en kostenUsd door en stuurt Authorization-header mee', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: 'token-2' } } })
    const body = { draft: 'Concepttekst', model: 'gpt-x', provider: 'openai', tokensIn: 10, tokensOut: 20, kostenUsd: 0.01 }
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue(body) })
    vi.stubGlobal('fetch', fetchMock)

    const resultaat = await vraagAiConcept('aanvraag-4')

    expect(fetchMock).toHaveBeenCalledWith('/api/ai-draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-2' },
      body: JSON.stringify({ aanvraagId: 'aanvraag-4' }),
    })
    expect(resultaat).toEqual(body)
  })
})
