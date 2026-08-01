import { supabase } from './supabase'

/** Alle actieve dialecten, alfabetisch op naam. */
export const getActieveDialecten = () =>
  supabase.from('dialects').select('*').eq('status', 'active').order('name')

/** Eén dialect op slug; error als het niet bestaat. */
export const getDialectBySlug = (slug) =>
  supabase.from('dialects').select('*').eq('slug', slug).single()
