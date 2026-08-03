import { supabase } from './supabase'

/** Beheerrechten van een gebruiker: dialecten waar hij dialect-admin van is, en of hij platform-admin is. */
export const getBeheerrechten = async (userId) => {
  const [{ data: dialectRijen }, { data: platformRij }] = await Promise.all([
    supabase.from('dialect_admins').select('dialect_id').eq('user_id', userId),
    supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
  ])

  return {
    beheerderVan: (dialectRijen ?? []).map((rij) => rij.dialect_id),
    isPlatformAdmin: !!platformRij,
  }
}
