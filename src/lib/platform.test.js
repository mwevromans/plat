import { describe, it, expect, vi, beforeEach } from 'vitest'

const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }))
vi.mock('./supabase', () => ({ supabase: { from: fromMock } }))

const { keurDialectAanvraagGoed, wijsDialectAanvraagAf } = await import('./platform')

function maakInsertSingleChain(result) {
  return {
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(result),
  }
}

function maakInsertChain(result) {
  return {
    insert: vi.fn().mockResolvedValue(result),
  }
}

function maakUpdateSelectChain(result) {
  return {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockResolvedValue(result),
  }
}

function maakDeleteChain(result) {
  return {
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue(result),
  }
}

describe('keurDialectAanvraagGoed', () => {
  const aanvraag = { id: 'aanvraag-1', requester_id: 'user-1', name: 'Venloos', region: 'Venlo' }
  const dialect = { id: 'dialect-1', slug: 'venloos', name: 'Venloos' }

  beforeEach(() => {
    fromMock.mockReset()
  })

  it('maakt dialect + dialect_admins aan en keurt de aanvraag goed bij succes', async () => {
    const dialectChain = maakInsertSingleChain({ data: dialect, error: null })
    const adminChain = maakInsertChain({ error: null })
    const updateChain = maakUpdateSelectChain({ data: [{ id: 'aanvraag-1' }], error: null })
    fromMock.mockReturnValueOnce(dialectChain).mockReturnValueOnce(adminChain).mockReturnValueOnce(updateChain)

    const { data, error } = await keurDialectAanvraagGoed(aanvraag)

    expect(fromMock).toHaveBeenNthCalledWith(1, 'dialects')
    expect(dialectChain.insert).toHaveBeenCalledWith({
      slug: 'venloos',
      name: 'Venloos',
      region: 'Venlo',
      status: 'active',
    })
    expect(fromMock).toHaveBeenNthCalledWith(2, 'dialect_admins')
    expect(adminChain.insert).toHaveBeenCalledWith({
      dialect_id: 'dialect-1',
      user_id: 'user-1',
      role: 'beheerder',
    })
    expect(fromMock).toHaveBeenNthCalledWith(3, 'dialect_requests')
    expect(updateChain.update).toHaveBeenCalledWith({ status: 'approved', dialect_id: 'dialect-1' })
    expect(fromMock).toHaveBeenCalledTimes(3)
    expect(data).toEqual([{ id: 'aanvraag-1' }])
    expect(error).toBeNull()
  })

  it('geeft een leesbare fout terug als de dialectnaam geen geldige slug oplevert, zonder enige insert', async () => {
    const { error } = await keurDialectAanvraagGoed({ ...aanvraag, name: '!!!' })

    expect(fromMock).not.toHaveBeenCalled()
    expect(error.message).toContain('Kan geen geldige URL-naam maken')
  })

  it('geeft een leesbare fout terug bij een gereserveerde slug, zonder enige insert', async () => {
    const { error } = await keurDialectAanvraagGoed({ ...aanvraag, name: 'Inloggen' })

    expect(fromMock).not.toHaveBeenCalled()
    expect(error.message).toContain('botst met een pagina van de app zelf')
  })

  it('geeft een leesbare fout terug bij een slugbotsing, zonder verdere stappen', async () => {
    const dialectChain = maakInsertSingleChain({ data: null, error: { code: '23505', message: 'duplicate key' } })
    fromMock.mockReturnValueOnce(dialectChain)

    const { error } = await keurDialectAanvraagGoed(aanvraag)

    expect(fromMock).toHaveBeenCalledTimes(1)
    expect(error.message).toContain('bestaat al')
  })

  it('verwijdert het net aangemaakte dialect (compensatie) als de dialect_admins-insert faalt', async () => {
    const dialectChain = maakInsertSingleChain({ data: dialect, error: null })
    const adminChain = maakInsertChain({ error: { message: 'admin-insert mislukt' } })
    const deleteChain = maakDeleteChain({ error: null })
    fromMock.mockReturnValueOnce(dialectChain).mockReturnValueOnce(adminChain).mockReturnValueOnce(deleteChain)

    const { error } = await keurDialectAanvraagGoed(aanvraag)

    expect(fromMock).toHaveBeenNthCalledWith(3, 'dialects')
    expect(deleteChain.delete).toHaveBeenCalled()
    expect(deleteChain.eq).toHaveBeenCalledWith('id', dialect.id)
    expect(error).toEqual({ message: 'admin-insert mislukt' })
  })

  it('rapporteert het dialect-id als de compensatie-delete na een mislukte dialect_admins-insert zelf faalt', async () => {
    const dialectChain = maakInsertSingleChain({ data: dialect, error: null })
    const adminChain = maakInsertChain({ error: { message: 'admin-insert mislukt' } })
    const deleteChain = maakDeleteChain({ error: { message: 'delete mislukt' } })
    fromMock.mockReturnValueOnce(dialectChain).mockReturnValueOnce(adminChain).mockReturnValueOnce(deleteChain)

    const { error } = await keurDialectAanvraagGoed(aanvraag)

    expect(error.message).toContain('admin-insert mislukt')
    expect(error.message).toContain('dialect-1')
    expect(error.message).toContain('handmatig')
  })

  it('verwijdert dialect_admins én dialect (dubbele compensatie) als de aanvraag al is afgehandeld (0 rijen)', async () => {
    const dialectChain = maakInsertSingleChain({ data: dialect, error: null })
    const adminChain = maakInsertChain({ error: null })
    const updateChain = maakUpdateSelectChain({ data: [], error: null })
    const adminDeleteChain = maakDeleteChain({ error: null })
    const dialectDeleteChain = maakDeleteChain({ error: null })
    fromMock
      .mockReturnValueOnce(dialectChain)
      .mockReturnValueOnce(adminChain)
      .mockReturnValueOnce(updateChain)
      .mockReturnValueOnce(adminDeleteChain)
      .mockReturnValueOnce(dialectDeleteChain)

    const { error } = await keurDialectAanvraagGoed(aanvraag)

    expect(fromMock).toHaveBeenNthCalledWith(4, 'dialect_admins')
    expect(adminDeleteChain.eq).toHaveBeenCalledWith('dialect_id', dialect.id)
    expect(fromMock).toHaveBeenNthCalledWith(5, 'dialects')
    expect(dialectDeleteChain.eq).toHaveBeenCalledWith('id', dialect.id)
    expect(error.message).toContain('al afgehandeld')
  })

  it('verwijdert dialect_admins én dialect (dubbele compensatie) als de aanvraag-update zelf een fout teruggeeft', async () => {
    const dialectChain = maakInsertSingleChain({ data: dialect, error: null })
    const adminChain = maakInsertChain({ error: null })
    const updateChain = maakUpdateSelectChain({ data: null, error: { message: 'update mislukt' } })
    const adminDeleteChain = maakDeleteChain({ error: null })
    const dialectDeleteChain = maakDeleteChain({ error: null })
    fromMock
      .mockReturnValueOnce(dialectChain)
      .mockReturnValueOnce(adminChain)
      .mockReturnValueOnce(updateChain)
      .mockReturnValueOnce(adminDeleteChain)
      .mockReturnValueOnce(dialectDeleteChain)

    const { error } = await keurDialectAanvraagGoed(aanvraag)

    expect(fromMock).toHaveBeenNthCalledWith(4, 'dialect_admins')
    expect(adminDeleteChain.eq).toHaveBeenCalledWith('dialect_id', dialect.id)
    expect(fromMock).toHaveBeenNthCalledWith(5, 'dialects')
    expect(dialectDeleteChain.eq).toHaveBeenCalledWith('id', dialect.id)
    expect(error).toEqual({ message: 'update mislukt' })
  })
})

describe('wijsDialectAanvraagAf', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('geeft { error } terug als de aanvraag al is afgehandeld (0 rijen geraakt)', async () => {
    fromMock.mockReturnValueOnce(maakUpdateSelectChain({ data: [], error: null }))

    const { error } = await wijsDialectAanvraagAf('aanvraag-1', 'geen behoefte')

    expect(error.message).toContain('al afgehandeld')
  })

  it('geeft geen fout als de aanvraag nog pending was', async () => {
    fromMock.mockReturnValueOnce(maakUpdateSelectChain({ data: [{ id: 'aanvraag-1' }], error: null }))

    const { error } = await wijsDialectAanvraagAf('aanvraag-1', 'geen behoefte')

    expect(error).toBeNull()
  })
})
