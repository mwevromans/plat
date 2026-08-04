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
 * Aantal actieve woorden per dialect, voor de home-kaarten. Eén losse
 * count-query (head: true, geen rijen) per dialect i.p.v. alle rijen ophalen
 * en zelf tellen — dat laatste liep tegen PostgREST's standaardcap van 1000
 * rijen aan (stille ondertelling + onnodige bandbreedte).
 * @param {string[]} dialectIds
 * @returns {Promise<{ data: Record<string, number> | null, error: object | null }>}
 */
export async function getWoordAantallen(dialectIds) {
  const resultaten = await Promise.all(
    dialectIds.map((id) =>
      supabase.from('words').select('id', { count: 'exact', head: true }).eq('dialect_id', id).eq('status', 'active')
    )
  )
  const fout = resultaten.find((r) => r.error)
  if (fout) return { data: null, error: fout.error }
  const aantallen = {}
  dialectIds.forEach((id, i) => {
    aantallen[id] = resultaten[i].count ?? 0
  })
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
