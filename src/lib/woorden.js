import { supabase } from './supabase'

/** Aantal woorden per pagina bij bladeren. */
export const PAGINA_GROOTTE = 24

/** Bladeren: alfabetisch, gepagineerd (pagina is 0-gebaseerd), met totaaltelling. */
export const getWoorden = (dialectId, pagina = 0) =>
  supabase
    .from('words')
    .select('id, slug, dialect_word, dutch_meaning, part_of_speech', { count: 'exact' })
    .eq('dialect_id', dialectId)
    .eq('status', 'active')
    .order('dialect_word')
    .range(pagina * PAGINA_GROOTTE, (pagina + 1) * PAGINA_GROOTTE - 1)

/** Bladeren op letterprefix (letterfilter), zelfde vorm/paginering als getWoorden. */
export const getWoordenMetLetter = (dialectId, letter, pagina = 0) =>
  supabase
    .from('words')
    .select('id, slug, dialect_word, dutch_meaning, part_of_speech', { count: 'exact' })
    .eq('dialect_id', dialectId)
    .eq('status', 'active')
    .ilike('dialect_word', `${letter}%`)
    .order('dialect_word')
    .range(pagina * PAGINA_GROOTTE, (pagina + 1) * PAGINA_GROOTTE - 1)

/**
 * Aantal actieve woorden per dialect, voor de home-kaarten. Eén query (dialect_id van
 * alle actieve woorden) i.p.v. een aparte count-query per dialect — bij een groeiend
 * aantal dialecten blijft dit één round-trip; RLS laat alleen actieve woorden zien.
 * @returns {Promise<{ data: Record<string, number> | null, error: object | null }>}
 */
export async function getWoordAantallen() {
  const { data, error } = await supabase.from('words').select('dialect_id').eq('status', 'active')
  if (error) return { data: null, error }
  const aantallen = {}
  for (const { dialect_id } of data ?? []) {
    aantallen[dialect_id] = (aantallen[dialect_id] ?? 0) + 1
  }
  return { data: aantallen, error: null }
}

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
