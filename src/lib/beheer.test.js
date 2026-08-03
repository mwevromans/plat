import { describe, it, expect, vi, beforeEach } from 'vitest'

const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }))
vi.mock('./supabase', () => ({ supabase: { from: fromMock } }))

const { keurInzendingGoed, vertaalAanvraag, wijsAanvraagAf } = await import('./beheer')

function maakInsertChain(result) {
  return {
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(result),
  }
}

function maakUpdateChain(result) {
  return {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue(result),
  }
}

function maakDeleteChain(result) {
  return {
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue(result),
  }
}

describe('keurInzendingGoed', () => {
  const inzending = { id: 'inz-1', dialect_id: 'd1', original_word: 'kel' }
  const velden = { dialectWord: 'kel', dutchMeaning: 'kar', exampleSentence: '', partOfSpeech: '' }
  const woord = { id: 'w1', dialect_word: 'kel' }

  beforeEach(() => {
    fromMock.mockReset()
  })

  it('werkt de inzending bij als woord-insert en submission-update beide slagen', async () => {
    const insertChain = maakInsertChain({ data: woord, error: null })
    const updateChain = maakUpdateChain({ error: null })
    fromMock.mockReturnValueOnce(insertChain).mockReturnValueOnce(updateChain)

    const { data, error } = await keurInzendingGoed(inzending, velden)

    expect(fromMock).toHaveBeenNthCalledWith(1, 'words')
    expect(fromMock).toHaveBeenNthCalledWith(2, 'word_submissions')
    expect(fromMock).toHaveBeenCalledTimes(2)
    expect(data).toEqual(woord)
    expect(error).toBeNull()
  })

  it('geeft de insert-fout terug zonder de inzending aan te raken', async () => {
    const insertChain = maakInsertChain({ data: null, error: { message: 'woord bestaat al' } })
    fromMock.mockReturnValueOnce(insertChain)

    const { error } = await keurInzendingGoed(inzending, velden)

    expect(fromMock).toHaveBeenCalledTimes(1)
    expect(error).toEqual({ message: 'woord bestaat al' })
  })

  it('verwijdert het net aangemaakte woord (compensatie) als de submission-update faalt', async () => {
    const insertChain = maakInsertChain({ data: woord, error: null })
    const updateChain = maakUpdateChain({ error: { message: 'update mislukt' } })
    const deleteChain = maakDeleteChain({ error: null })
    fromMock
      .mockReturnValueOnce(insertChain) // words insert
      .mockReturnValueOnce(updateChain) // word_submissions update
      .mockReturnValueOnce(deleteChain) // words delete (compensatie)

    const { error } = await keurInzendingGoed(inzending, velden)

    expect(fromMock).toHaveBeenNthCalledWith(3, 'words')
    expect(deleteChain.delete).toHaveBeenCalled()
    expect(deleteChain.eq).toHaveBeenCalledWith('id', woord.id)
    expect(error).toEqual({ message: 'update mislukt' })
  })

  it('geeft een fout met het woord-id als ook de compenserende verwijdering faalt', async () => {
    const insertChain = maakInsertChain({ data: woord, error: null })
    const updateChain = maakUpdateChain({ error: { message: 'update mislukt' } })
    const deleteChain = maakDeleteChain({ error: { message: 'delete mislukt' } })
    fromMock
      .mockReturnValueOnce(insertChain)
      .mockReturnValueOnce(updateChain)
      .mockReturnValueOnce(deleteChain)

    const { error } = await keurInzendingGoed(inzending, velden)

    expect(error.message).toContain(woord.id)
  })
})

function maakUpdateSelectChain(result) {
  return {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockResolvedValue(result),
  }
}

describe('vertaalAanvraag', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('geeft { error } terug als de aanvraag al is afgehandeld (0 rijen geraakt)', async () => {
    fromMock.mockReturnValueOnce(maakUpdateSelectChain({ data: [], error: null }))

    const { error } = await vertaalAanvraag('a1', { translatedText: 't', translatedBy: 'u1', trainingEligible: true })

    expect(error.message).toContain('al afgehandeld')
  })

  it('geeft geen fout als de aanvraag nog pending was', async () => {
    fromMock.mockReturnValueOnce(maakUpdateSelectChain({ data: [{ id: 'a1' }], error: null }))

    const { error } = await vertaalAanvraag('a1', { translatedText: 't', translatedBy: 'u1', trainingEligible: true })

    expect(error).toBeNull()
  })
})

describe('wijsAanvraagAf', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('geeft { error } terug als de aanvraag al is afgehandeld (0 rijen geraakt)', async () => {
    fromMock.mockReturnValueOnce(maakUpdateSelectChain({ data: [], error: null }))

    const { error } = await wijsAanvraagAf('a1', 'reden')

    expect(error.message).toContain('al afgehandeld')
  })

  it('geeft geen fout als de aanvraag nog pending was', async () => {
    fromMock.mockReturnValueOnce(maakUpdateSelectChain({ data: [{ id: 'a1' }], error: null }))

    const { error } = await wijsAanvraagAf('a1', 'reden')

    expect(error).toBeNull()
  })
})
