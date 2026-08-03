import { supabase } from './supabase'
import { slugify } from './slugify'

/** Openstaande dialect-aanvragen, oudste eerst. */
export const getDialectAanvragen = () =>
  supabase
    .from('dialect_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

/** Alle dialecten (incl. pending/archived), op naam. */
export const getAlleDialecten = () =>
  supabase
    .from('dialects')
    .select('*')
    .order('name')

/**
 * Keurt een dialect-aanvraag goed: maakt eerst het dialect aan, maakt de aanvrager
 * daarna beheerder van dat dialect, en werkt pas dan de aanvraag bij (status 'approved'
 * + dialect_id). Bij een unieke-constraint-fout op de slug blijft de aanvraag ongewijzigd
 * en komt een leesbare fout terug voor de UI. Faalt de dialect_admins-insert na een
 * geslaagde dialect-insert, dan wordt het net aangemaakte dialect weer verwijderd
 * (compensatie, patroon keurInzendingGoed uit beheer.js). Blijkt de aanvraag bij de
 * laatste stap al afgehandeld (0 rijen geraakt), dan worden zowel de dialect_admins-rij
 * als het dialect weer verwijderd (dubbele compensatie) zodat de flow herhaalbaar blijft.
 */
export async function keurDialectAanvraagGoed(aanvraag) {
  const { data: dialect, error: dialectError } = await supabase
    .from('dialects')
    .insert({
      slug: slugify(aanvraag.name),
      name: aanvraag.name,
      region: aanvraag.region,
      status: 'active',
    })
    .select()
    .single()

  if (dialectError) {
    if (dialectError.code === '23505') {
      return { error: { message: 'Er bestaat al een dialect met deze naam (slug botst met een bestaand dialect).' } }
    }
    return { error: dialectError }
  }

  const { error: adminError } = await supabase
    .from('dialect_admins')
    .insert({ dialect_id: dialect.id, user_id: aanvraag.requester_id, role: 'beheerder' })

  if (adminError) {
    await supabase.from('dialects').delete().eq('id', dialect.id)
    return { error: adminError }
  }

  const { data, error } = await supabase
    .from('dialect_requests')
    .update({ status: 'approved', dialect_id: dialect.id })
    .eq('id', aanvraag.id)
    .eq('status', 'pending')
    .select()

  if (!error && (data ?? []).length === 0) {
    await supabase.from('dialect_admins').delete().eq('dialect_id', dialect.id)
    await supabase.from('dialects').delete().eq('id', dialect.id)
    return { error: { message: 'Aanvraag is al afgehandeld.' } }
  }

  return { data, error }
}

/** Wijst een dialect-aanvraag af met reden. Faalt met foutmelding als de aanvraag niet meer pending is. */
export async function wijsDialectAanvraagAf(id, reden) {
  const { data, error } = await supabase
    .from('dialect_requests')
    .update({ status: 'rejected', rejection_reason: reden })
    .eq('id', id)
    .eq('status', 'pending')
    .select()

  if (!error && (data ?? []).length === 0) {
    return { error: { message: 'Aanvraag is al afgehandeld.' } }
  }
  return { data, error }
}
