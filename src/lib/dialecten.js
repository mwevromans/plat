import { supabase } from './supabase'

export const getActieveDialecten = () =>
  supabase.from('dialects').select('*').eq('status', 'active').order('name')

export const getDialectBySlug = (slug) =>
  supabase.from('dialects').select('*').eq('slug', slug).single()
