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

/** Slugs die al door de app zelf gebruikt worden; een dialect mag hier niet mee botsen. */
const GERESERVEERDE_SLUGS = ['inloggen', 'platform', 'mijn-aanvragen', 'dialect-aanvragen']

/**
 * Keurt een dialect-aanvraag goed: maakt eerst het dialect aan, maakt de aanvrager
 * daarna beheerder van dat dialect, en werkt pas dan de aanvraag bij (status 'approved'
 * + dialect_id). Levert de dialectnaam geen (of een gereserveerde) slug op, dan wordt
 * er niets ingevoerd en komt direct een leesbare fout terug. Bij een unieke-constraint-fout
 * op de slug blijft de aanvraag ongewijzigd en komt een leesbare fout terug voor de UI.
 * Faalt de dialect_admins-insert na een geslaagde dialect-insert, dan wordt het net
 * aangemaakte dialect weer verwijderd (compensatie, patroon keurInzendingGoed uit
 * beheer.js). Faalt de aanvraag-update, of blijkt de aanvraag al afgehandeld (0 rijen
 * geraakt), dan worden zowel de dialect_admins-rij als het dialect weer verwijderd
 * (dubbele compensatie) zodat de flow herhaalbaar blijft; lukt zo'n opruim-delete zelf
 * niet, dan komt het dialect-id in de foutmelding zodat een beheerder handmatig kan
 * opruimen (patroon keurInzendingGoed uit beheer.js).
 */
export async function keurDialectAanvraagGoed(aanvraag) {
  const slug = slugify(aanvraag.name)

  if (!slug) {
    return { error: { message: 'Kan geen geldige URL-naam maken uit deze dialectnaam.' } }
  }
  if (GERESERVEERDE_SLUGS.includes(slug)) {
    return { error: { message: 'Deze naam botst met een pagina van de app zelf.' } }
  }

  const { data: dialect, error: dialectError } = await supabase
    .from('dialects')
    .insert({
      slug,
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
    const { error: deleteError } = await supabase.from('dialects').delete().eq('id', dialect.id)
    if (deleteError) {
      return {
        error: {
          message: `Beheerder maken is mislukt (${adminError.message}) én het aangemaakte dialect (id: ${dialect.id}) kon niet automatisch worden opgeruimd. Vraag een beheerder om dialect ${dialect.id} handmatig te verwijderen.`,
        },
      }
    }
    return { error: adminError }
  }

  const { data, error } = await supabase
    .from('dialect_requests')
    .update({ status: 'approved', dialect_id: dialect.id })
    .eq('id', aanvraag.id)
    .eq('status', 'pending')
    .select()

  if (error || (data ?? []).length === 0) {
    const { error: adminDeleteError } = await supabase.from('dialect_admins').delete().eq('dialect_id', dialect.id)
    if (adminDeleteError) {
      return {
        error: {
          message: `Bijwerken van de aanvraag is mislukt én de dialect_admins-rij (dialect_id: ${dialect.id}) kon niet automatisch worden opgeruimd. Vraag een beheerder om dialect ${dialect.id} handmatig op te ruimen.`,
        },
      }
    }

    const { error: dialectDeleteError } = await supabase.from('dialects').delete().eq('id', dialect.id)
    if (dialectDeleteError) {
      return {
        error: {
          message: `Bijwerken van de aanvraag is mislukt én het aangemaakte dialect (id: ${dialect.id}) kon niet automatisch worden opgeruimd. Vraag een beheerder om dialect ${dialect.id} handmatig te verwijderen.`,
        },
      }
    }

    return { error: error ?? { message: 'Aanvraag is al afgehandeld.' } }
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
