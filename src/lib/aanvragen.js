import { supabase } from './supabase'
import { PAGINA_GROOTTE } from './woorden'

/** Nieuwe vertaalaanvraag; enkel de kolommen die RLS toestaat. */
export const maakAanvraag = ({ dialectId, requesterId, sourceText, contextNote, isPublic }) =>
  supabase
    .from('translation_requests')
    .insert({
      dialect_id: dialectId,
      requester_id: requesterId,
      source_text: sourceText,
      context_note: contextNote,
      is_public: isPublic,
    })
    .select()
    .single()

/** Eigen aanvragen over alle dialecten, nieuwste eerst. */
export const getMijnAanvragen = (userId) =>
  supabase
    .from('translation_requests')
    .select('*, dialects(name, slug)')
    .eq('requester_id', userId)
    .order('created_at', { ascending: false })

/** Publieke vertaalhistorie van een dialect, gepagineerd. */
export const getPubliekeVertalingen = (dialectId, pagina = 0) =>
  supabase
    .from('translation_requests')
    .select('id, source_text, translated_text, translated_at', { count: 'exact' })
    .eq('dialect_id', dialectId)
    .eq('status', 'translated')
    .eq('is_public', true)
    .order('translated_at', { ascending: false })
    .range(pagina * PAGINA_GROOTTE, (pagina + 1) * PAGINA_GROOTTE - 1)
