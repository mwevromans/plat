// Pure mapfuncties oud Kessels-schema → nieuw Plat!-schema.
// Los van het uitvoerende script zodat ze unit-testbaar zijn.

/** Zet een rij uit kessels.words om naar een rij voor de nieuwe words-tabel. */
export function mapWoord(oud, dialectId) {
  return {
    dialect_id: dialectId,
    slug: oud.slug,
    dialect_word: oud.kessels_word,
    dutch_meaning: oud.dutch_meaning,
    example_sentence: oud.example_sentence ?? null,
    etymology: oud.etymology ?? null,
    part_of_speech: oud.part_of_speech ?? null,
    status: oud.status,
    created_at: oud.created_at,
  }
}

/** Zet een rij uit kessels.submissions om naar { tabel, rij } voor word_submissions of translation_requests. */
export function mapInzending(oud, dialectId) {
  if (oud.submission_type === 'word') {
    return {
      tabel: 'word_submissions',
      rij: {
        dialect_id: dialectId,
        submitted_by: null,
        original_word: oud.original_text,
        dutch_meaning: null,
        context_note: oud.context_note ?? null,
        status: oud.status,
        rejection_reason: oud.rejection_reason ?? null,
        created_at: oud.created_at,
      },
    }
  }

  const vertaald = oud.status === 'approved'
  return {
    tabel: 'translation_requests',
    rij: {
      dialect_id: dialectId,
      requester_id: null,
      source_text: oud.original_text,
      context_note: oud.context_note ?? null,
      status: vertaald ? 'translated' : oud.status,
      translated_text: vertaald ? oud.corrected_text : null,
      translated_at: vertaald ? oud.approved_at : null,
      rejection_reason: oud.rejection_reason ?? null,
      is_public: false, // oude site had geen publieke zinnen-historie; veilig default
      training_eligible: oud.training_eligible ?? false,
      created_at: oud.created_at,
    },
  }
}
