// Eenmalige datamigratie: oud Kessels-Supabase-project → nieuw Plat!-project.
// Draaien: node scripts/migreer-kessels.mjs
// Vereist env: KESSELS_SUPABASE_URL, KESSELS_SERVICE_ROLE_KEY,
//              PLAT_SUPABASE_URL, PLAT_SERVICE_ROLE_KEY
// Idempotent genoeg voor herhaald draaien tegen een lege doel-database;
// bij een tweede run op gevulde data weigeren de UNIQUE-constraints dubbele woorden.
import { createClient } from '@supabase/supabase-js'
import { mapWoord, mapInzending } from './kessels-mapping.mjs'

const vereist = ['KESSELS_SUPABASE_URL', 'KESSELS_SERVICE_ROLE_KEY', 'PLAT_SUPABASE_URL', 'PLAT_SERVICE_ROLE_KEY']
for (const naam of vereist) {
  if (!process.env[naam]) {
    console.error(`Ontbrekende omgevingsvariabele: ${naam}`)
    process.exit(1)
  }
}

const oud = createClient(process.env.KESSELS_SUPABASE_URL, process.env.KESSELS_SERVICE_ROLE_KEY, {
  db: { schema: 'kessels' },
})
const nieuw = createClient(process.env.PLAT_SUPABASE_URL, process.env.PLAT_SERVICE_ROLE_KEY)

function stopBijFout(stap, error) {
  if (error) {
    console.error(`Fout bij ${stap}:`, error.message)
    process.exit(1)
  }
}

// 1. Doel-dialect opzoeken
const { data: dialect, error: dialectFout } = await nieuw
  .from('dialects').select('id').eq('slug', 'kessels').single()
stopBijFout('dialect opzoeken (draai eerst migratie 0001)', dialectFout)

// 2. Woorden
const { data: woorden, error: woordenFout } = await oud.from('words').select('*')
stopBijFout('oude woorden lezen', woordenFout)
if (woorden.length > 0) {
  const { error } = await nieuw.from('words').insert(woorden.map((w) => mapWoord(w, dialect.id)))
  stopBijFout('woorden invoegen', error)
}
console.log(`Woorden gemigreerd: ${woorden.length}`)

// 3. Inzendingen (zinnen → translation_requests, woorden → word_submissions)
const { data: inzendingen, error: inzendFout } = await oud.from('submissions').select('*')
stopBijFout('oude inzendingen lezen', inzendFout)
const perTabel = { translation_requests: [], word_submissions: [] }
for (const rij of inzendingen) {
  const { tabel, rij: nieuweRij } = mapInzending(rij, dialect.id)
  perTabel[tabel].push(nieuweRij)
}
for (const [tabel, rijen] of Object.entries(perTabel)) {
  if (rijen.length > 0) {
    const { error } = await nieuw.from(tabel).insert(rijen)
    stopBijFout(`${tabel} invoegen`, error)
  }
  console.log(`${tabel} gemigreerd: ${rijen.length}`)
}

// 4. Controle-tellingen
const { count: aantalWoorden, error: telFout } = await nieuw.from('words').select('*', { count: 'exact', head: true })
stopBijFout('controle-telling', telFout)
console.log(`Controle — woorden in doel-database: ${aantalWoorden}`)
console.log('Klaar. Controleer de aantallen tegen het oude project.')
