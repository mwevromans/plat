import { describe, it, expect, vi, beforeEach } from 'vitest'

// Geen bestaand testpatroon voor woorden.js zelf (alleen beheer.js/platform.js hebben
// lib-tests met dit supabase-mockpatroon); dit hergebruikt datzelfde patroon.
const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }))
vi.mock('./supabase', () => ({ supabase: { from: fromMock } }))

const { getWoordenMetLetter, getWoordAantallen, PAGINA_GROOTTE } = await import('./woorden')

function maakSelectChain(result) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue(result),
  }
  return chain
}

describe('getWoordenMetLetter', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('filtert op letterprefix (ilike) binnen het dialect, met dezelfde paginering als getWoorden', async () => {
    const chain = maakSelectChain({ data: [{ id: 'w1' }], count: 1 })
    fromMock.mockReturnValueOnce(chain)

    const { data, count } = await getWoordenMetLetter('d1', 'K', 1)

    expect(fromMock).toHaveBeenCalledWith('words')
    expect(chain.eq).toHaveBeenCalledWith('dialect_id', 'd1')
    expect(chain.eq).toHaveBeenCalledWith('status', 'active')
    expect(chain.ilike).toHaveBeenCalledWith('dialect_word', 'K%')
    expect(chain.range).toHaveBeenCalledWith(PAGINA_GROOTTE, PAGINA_GROOTTE * 2 - 1)
    expect(data).toEqual([{ id: 'w1' }])
    expect(count).toBe(1)
  })
})

describe('getWoordAantallen', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('telt actieve woorden per dialect_id', async () => {
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockResolvedValue({
        data: [{ dialect_id: 'd1' }, { dialect_id: 'd1' }, { dialect_id: 'd2' }],
        error: null,
      }),
    }
    fromMock.mockReturnValueOnce(chain)

    const { data, error } = await getWoordAantallen()

    expect(fromMock).toHaveBeenCalledWith('words')
    expect(chain.eq).toHaveBeenCalledWith('status', 'active')
    expect(data).toEqual({ d1: 2, d2: 1 })
    expect(error).toBeNull()
  })

  it('geeft de fout terug zonder te tellen als de query mislukt', async () => {
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockResolvedValue({ data: null, error: { message: 'kapot' } }),
    }
    fromMock.mockReturnValueOnce(chain)

    const { data, error } = await getWoordAantallen()

    expect(data).toBeNull()
    expect(error).toEqual({ message: 'kapot' })
  })
})
