import { describe, it, expect } from 'vitest'
import { mapWoord, mapInzending } from './kessels-mapping.mjs'

const DIALECT_ID = 'd1a1e0c7-0000-0000-0000-000000000001'

describe('mapWoord', () => {
  it('zet een oud woord om naar een nieuwe words-rij', () => {
    const oud = {
      slug: 'sjoon',
      kessels_word: 'sjoon',
      dutch_meaning: 'mooi',
      example_sentence: 'Wat ein sjoon medje.',
      etymology: null,
      part_of_speech: 'bijvoeglijk nw.',
      status: 'active',
      created_at: '2026-05-23T10:00:00Z',
    }
    expect(mapWoord(oud, DIALECT_ID)).toEqual({
      dialect_id: DIALECT_ID,
      slug: 'sjoon',
      dialect_word: 'sjoon',
      dutch_meaning: 'mooi',
      example_sentence: 'Wat ein sjoon medje.',
      etymology: null,
      part_of_speech: 'bijvoeglijk nw.',
      status: 'active',
      created_at: '2026-05-23T10:00:00Z',
    })
  })
})

describe('mapInzending', () => {
  it('zet een goedgekeurde zin om naar een translated, niet-publieke aanvraag', () => {
    const oud = {
      submission_type: 'sentence',
      original_text: 'Wat een mooi meisje.',
      corrected_text: 'Wat ein sjoon medje.',
      context_note: 'voor een kaartje',
      status: 'approved',
      rejection_reason: null,
      training_eligible: true,
      approved_at: '2026-05-24T10:00:00Z',
      created_at: '2026-05-23T10:00:00Z',
    }
    expect(mapInzending(oud, DIALECT_ID)).toEqual({
      tabel: 'translation_requests',
      rij: {
        dialect_id: DIALECT_ID,
        requester_id: null,
        source_text: 'Wat een mooi meisje.',
        context_note: 'voor een kaartje',
        status: 'translated',
        translated_text: 'Wat ein sjoon medje.',
        translated_at: '2026-05-24T10:00:00Z',
        rejection_reason: null,
        is_public: false,
        training_eligible: true,
        created_at: '2026-05-23T10:00:00Z',
      },
    })
  })

  it('zet een pending zin om met status pending', () => {
    const oud = {
      submission_type: 'sentence',
      original_text: 'Tot morgen!',
      corrected_text: null,
      context_note: null,
      status: 'pending',
      rejection_reason: null,
      training_eligible: false,
      approved_at: null,
      created_at: '2026-05-23T10:00:00Z',
    }
    const { tabel, rij } = mapInzending(oud, DIALECT_ID)
    expect(tabel).toBe('translation_requests')
    expect(rij.status).toBe('pending')
    expect(rij.translated_text).toBe(null)
  })

  it('zet een woord-inzending om naar word_submissions', () => {
    const oud = {
      submission_type: 'word',
      original_text: 'kal',
      corrected_text: 'kal',
      context_note: 'praat',
      status: 'approved',
      rejection_reason: null,
      training_eligible: false,
      approved_at: '2026-05-24T10:00:00Z',
      created_at: '2026-05-23T10:00:00Z',
    }
    expect(mapInzending(oud, DIALECT_ID)).toEqual({
      tabel: 'word_submissions',
      rij: {
        dialect_id: DIALECT_ID,
        submitted_by: null,
        original_word: 'kal',
        dutch_meaning: null,
        context_note: 'praat',
        status: 'approved',
        rejection_reason: null,
        created_at: '2026-05-23T10:00:00Z',
      },
    })
  })
})
