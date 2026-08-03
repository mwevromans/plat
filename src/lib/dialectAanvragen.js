import { supabase } from './supabase'

/** Nieuwe dialect-aanvraag; enkel de kolommen die RLS toestaat. */
export const maakDialectAanvraag = ({ requesterId, name, region, motivation }) =>
  supabase
    .from('dialect_requests')
    .insert({
      requester_id: requesterId,
      name,
      region,
      motivation,
    })
    .select()
    .single()

/** Eigen dialect-aanvragen, nieuwste eerst. */
export const getMijnDialectAanvragen = (userId) =>
  supabase
    .from('dialect_requests')
    .select('*')
    .eq('requester_id', userId)
    .order('created_at', { ascending: false })
