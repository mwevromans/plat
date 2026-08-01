import { supabase } from './supabase'

/** Aantal woorden per pagina bij bladeren. */
export const PAGINA_GROOTTE = 24

/** Bladeren: alfabetisch, gepagineerd (pagina is 0-gebaseerd), met totaaltelling. */
export const getWoorden = (dialectId, pagina = 0) =>
  supabase
    .from('words')
    .select('id, slug, dialect_word, dutch_meaning', { count: 'exact' })
    .eq('dialect_id', dialectId)
    .eq('status', 'active')
    .order('dialect_word')
    .range(pagina * PAGINA_GROOTTE, (pagina + 1) * PAGINA_GROOTTE - 1)

/** Zoeken: full-text op woord + betekenis + voorbeeldzin. type 'websearch' maakt gebruikersinvoer veilig voor to_tsquery. */
export const zoekWoorden = (dialectId, term) =>
  supabase
    .from('words')
    .select('id, slug, dialect_word, dutch_meaning')
    .eq('dialect_id', dialectId)
    .eq('status', 'active')
    .textSearch('search_vector', term, { type: 'websearch', config: 'simple' })
    .order('dialect_word')
    .limit(50)

/** Eén woord op slug binnen een dialect. */
export const getWoordBySlug = (dialectId, woordSlug) =>
  supabase
    .from('words')
    .select('*')
    .eq('dialect_id', dialectId)
    .eq('slug', woordSlug)
    .single()
