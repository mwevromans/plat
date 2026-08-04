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

/** Bouwt een chain voor de head:true count-query: eerste .eq() (dialect_id) blijft
 *  chainable, tweede .eq() (status) lost op naar het resultaat — zoals de echte
 *  supabase-builder pas "thenable" wordt na de laatste schakel. */
function maakCountChain(result) {
  let aantalEqCalls = 0
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockImplementation(() => {
      aantalEqCalls += 1
      return aantalEqCalls < 2 ? chain : Promise.resolve(result)
    }),
  }
  return chain
}

describe('getWoordAantallen', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('telt actieve woorden per dialect via een losse count-query per dialect', async () => {
    const chainD1 = maakCountChain({ count: 2, error: null })
    const chainD2 = maakCountChain({ count: 1, error: null })
    fromMock.mockReturnValueOnce(chainD1).mockReturnValueOnce(chainD2)

    const { data, error } = await getWoordAantallen(['d1', 'd2'])

    expect(fromMock).toHaveBeenCalledWith('words')
    expect(chainD1.select).toHaveBeenCalledWith('id', { count: 'exact', head: true })
    expect(chainD1.eq).toHaveBeenCalledWith('dialect_id', 'd1')
    expect(chainD1.eq).toHaveBeenCalledWith('status', 'active')
    expect(chainD2.eq).toHaveBeenCalledWith('dialect_id', 'd2')
    expect(data).toEqual({ d1: 2, d2: 1 })
    expect(error).toBeNull()
  })

  it('geeft de fout terug zonder te tellen als een van de queries mislukt', async () => {
    const chainD1 = maakCountChain({ count: null, error: { message: 'kapot' } })
    fromMock.mockReturnValueOnce(chainD1)

    const { data, error } = await getWoordAantallen(['d1'])

    expect(data).toBeNull()
    expect(error).toEqual({ message: 'kapot' })
  })
})
