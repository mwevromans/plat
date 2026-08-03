import { supabase } from './supabase'
import { slugify } from './slugify'
import { PAGINA_GROOTTE } from './woorden'

/** Openstaande vertaalaanvragen van een dialect, oudste eerst. */
export const getWachtrij = (dialectId) =>
  supabase
    .from('translation_requests')
    .select('*')
    .eq('dialect_id', dialectId)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

/** Rondt een vertaalaanvraag af: status 'translated' + vertaling. Faalt met foutmelding als de aanvraag niet meer pending is (al afgehandeld). */
export async function vertaalAanvraag(id, { translatedText, translatedBy, trainingEligible }) {
  const { data, error } = await supabase
    .from('translation_requests')
    .update({
      status: 'translated',
      translated_text: translatedText,
      translated_by: translatedBy,
      translated_at: new Date().toISOString(),
      training_eligible: trainingEligible,
    })
    .eq('id', id)
    .eq('status', 'pending')
    .select()

  if (!error && (data ?? []).length === 0) {
    return { error: { message: 'Aanvraag is al afgehandeld.' } }
  }
  return { data, error }
}

/** Wijst een vertaalaanvraag af met reden. Faalt met foutmelding als de aanvraag niet meer pending is (al afgehandeld). */
export async function wijsAanvraagAf(id, reden) {
  const { data, error } = await supabase
    .from('translation_requests')
    .update({ status: 'rejected', rejection_reason: reden })
    .eq('id', id)
    .eq('status', 'pending')
    .select()

  if (!error && (data ?? []).length === 0) {
    return { error: { message: 'Aanvraag is al afgehandeld.' } }
  }
  return { data, error }
}

/** Openstaande woordinzendingen van een dialect, oudste eerst. */
export const getInzendingen = (dialectId) =>
  supabase
    .from('word_submissions')
    .select('*')
    .eq('dialect_id', dialectId)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

/**
 * Keurt een inzending goed: maakt eerst het woord aan, en werkt pas bij succes
 * de inzending bij (status 'approved' + word_id). Bij een unieke-constraint-fout
 * op het woord blijft de inzending ongewijzigd en komt de fout terug voor de UI.
 * Faalt de submission-update na een geslaagde woord-insert, dan wordt het net
 * aangemaakte woord weer verwijderd (compensatie) zodat de flow herhaalbaar blijft;
 * lukt ook die verwijdering niet, dan komt het woord-id in de foutmelding zodat
 * een beheerder handmatig kan opruimen.
 */
export async function keurInzendingGoed(inzending, { dialectWord, dutchMeaning, exampleSentence, partOfSpeech }) {
  const { data: woord, error: woordError } = await supabase
    .from('words')
    .insert({
      dialect_id: inzending.dialect_id,
      slug: slugify(dialectWord),
      dialect_word: dialectWord,
      dutch_meaning: dutchMeaning,
      example_sentence: exampleSentence,
      part_of_speech: partOfSpeech,
    })
    .select()
    .single()

  if (woordError) return { error: woordError }

  const { error } = await supabase
    .from('word_submissions')
    .update({ status: 'approved', word_id: woord.id })
    .eq('id', inzending.id)

  if (error) {
    const { error: verwijderError } = await supabase.from('words').delete().eq('id', woord.id)
    if (verwijderError) {
      return {
        error: {
          message: `Bijwerken van de inzending is mislukt én het aangemaakte woord (id: ${woord.id}) kon niet automatisch worden opgeruimd. Vraag een beheerder om woord ${woord.id} handmatig te verwijderen.`,
        },
      }
    }
    return { error }
  }

  return { data: woord, error: null }
}

/** Wijst een woordinzending af met reden. */
export const wijsInzendingAf = (id, reden) =>
  supabase
    .from('word_submissions')
    .update({ status: 'rejected', rejection_reason: reden })
    .eq('id', id)

/** Maakt een nieuw woord aan (slug wordt afgeleid van dialect_word). */
export const maakWoord = (dialectId, { dialectWord, dutchMeaning, exampleSentence, partOfSpeech }) =>
  supabase
    .from('words')
    .insert({
      dialect_id: dialectId,
      slug: slugify(dialectWord),
      dialect_word: dialectWord,
      dutch_meaning: dutchMeaning,
      example_sentence: exampleSentence,
      part_of_speech: partOfSpeech,
    })
    .select()
    .single()

/** Werkt een bestaand woord bij (bv. tekstvelden of status active/deprecated). */
export const updateWoord = (id, velden) =>
  supabase
    .from('words')
    .update(velden)
    .eq('id', id)
    .select()
    .single()

/** Alle woorden van een dialect voor beheer, inclusief deprecated, gepagineerd. */
export const getAlleWoorden = (dialectId, pagina = 0) =>
  supabase
    .from('words')
    .select('*', { count: 'exact' })
    .eq('dialect_id', dialectId)
    .order('dialect_word')
    .range(pagina * PAGINA_GROOTTE, (pagina + 1) * PAGINA_GROOTTE - 1)

/** Nieuwe woordinzending; enkel de kolommen die RLS toestaat (status blijft default pending). */
export const maakInzending = ({ dialectId, submittedBy, originalWord, dutchMeaning, contextNote }) =>
  supabase
    .from('word_submissions')
    .insert({
      dialect_id: dialectId,
      submitted_by: submittedBy,
      original_word: originalWord,
      dutch_meaning: dutchMeaning,
      context_note: contextNote,
    })
    .select()
    .single()
