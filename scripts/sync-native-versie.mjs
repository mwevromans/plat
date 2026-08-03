// Trekt de native storeversies gelijk met package.json en hoogt de buildnummers op.
// Gebruik: node scripts/sync-native-versie.mjs [--dry-run]
//
// Waarom: de native app is een Capacitor-schil om exact dezelfde webbuild
// (capacitor.config.json → webDir: "dist"), dus een storerelease is een bevroren
// momentopname van de website. Eén versienummer voor alles voorkomt dat de
// footer (v{__APP_VERSION__} uit package.json) iets anders zegt dan de store.
//
// Draaien vlak vóór `npx cap sync`, daarna committen.
//
//   --dry-run  toon wat er zou veranderen, schrijf niets

import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const dryRun = process.argv.includes('--dry-run')

const pad = (p) => new URL(p, import.meta.url)
const GRADLE = pad('../android/app/build.gradle')
const PBXPROJ = pad('../ios/App/App.xcodeproj/project.pbxproj')

if (!existsSync(GRADLE) || !existsSync(PBXPROJ)) {
  console.log('android/ en ios/ bestaan nog niet (npx cap add moet nog draaien). Niets te doen.')
  process.exit(0)
}

const versie = JSON.parse(readFileSync(pad('../package.json'), 'utf8')).version

// Apple's MARKETING_VERSION accepteert alleen 1-3 getallen gescheiden door punten
// (geen pre-release-suffix zoals 2.5.0-rc1). Vang dat hier af i.p.v. bij het uploaden.
if (!/^\d+(\.\d+){0,2}$/.test(versie)) {
  console.error(`✗ package.json-versie "${versie}" is niet bruikbaar als storeversie.`)
  console.error('  Apple accepteert alleen 1-3 getallen gescheiden door punten.')
  process.exit(1)
}

// Vervangt precies `verwacht` treffers, anders foutmelding: bij een gewijzigde
// projectstructuur liever hard falen dan stilletjes één van de twee build-configuraties
// (Debug/Release) overslaan en met een half-gesynchroniseerd project de store in.
function vervang(inhoud, bestand, regex, verwacht) {
  const treffers = [...inhoud.matchAll(regex)]
  if (treffers.length !== verwacht) {
    console.error(`✗ ${bestand}: ${treffers.length} treffers voor ${regex}, ${verwacht} verwacht.`)
    console.error('  Het bestand is van structuur veranderd — pas dit script aan.')
    process.exit(1)
  }
  return treffers.map((t) => t[1])
}

// Buildnummers lopen per platform hun eigen monotone spoor: ze horen niet bij de
// marketingversie en mogen dus nooit resetten als die verandert.
const volgende = (waarden, label) => {
  const uniek = [...new Set(waarden)]
  if (uniek.length !== 1) {
    console.error(`✗ ${label}: buildnummers lopen uiteen (${uniek.join(', ')}) — handmatig gelijktrekken.`)
    process.exit(1)
  }
  return Number(uniek[0]) + 1
}

const wijzigingen = []

// --- Android ---------------------------------------------------------------
let gradle = readFileSync(GRADLE, 'utf8')

const gradleCode = vervang(gradle, 'build.gradle', /versionCode (\d+)/g, 1)
const nieuwCode = volgende(gradleCode, 'Android versionCode')
gradle = gradle.replace(/versionCode \d+/g, `versionCode ${nieuwCode}`)
wijzigingen.push(['Android versionCode', gradleCode[0], String(nieuwCode)])

const gradleNaam = vervang(gradle, 'build.gradle', /versionName "([^"]+)"/g, 1)
gradle = gradle.replace(/versionName "[^"]+"/g, `versionName "${versie}"`)
wijzigingen.push(['Android versionName', gradleNaam[0], versie])

// --- iOS -------------------------------------------------------------------
// Twee treffers per instelling: de Debug- en de Release-configuratie.
let pbxproj = readFileSync(PBXPROJ, 'utf8')

const iosBuild = vervang(pbxproj, 'project.pbxproj', /CURRENT_PROJECT_VERSION = (\d+);/g, 2)
const nieuwIosBuild = volgende(iosBuild, 'iOS CURRENT_PROJECT_VERSION')
pbxproj = pbxproj.replace(/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${nieuwIosBuild};`)
wijzigingen.push(['iOS build (CURRENT_PROJECT_VERSION)', iosBuild[0], String(nieuwIosBuild)])

const iosVersie = vervang(pbxproj, 'project.pbxproj', /MARKETING_VERSION = ([^;]+);/g, 2)
pbxproj = pbxproj.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${versie};`)
wijzigingen.push(['iOS versie (MARKETING_VERSION)', iosVersie[0], versie])

// --- Rapport ---------------------------------------------------------------
console.log(`package.json: ${versie}\n`)
for (const [label, oud, nieuw] of wijzigingen) {
  console.log(`  ${oud === nieuw ? '=' : '→'} ${label.padEnd(36)} ${oud}  →  ${nieuw}`)
}

if (dryRun) {
  console.log('\n(--dry-run: niets geschreven)')
  process.exit(0)
}

writeFileSync(GRADLE, gradle)
writeFileSync(PBXPROJ, pbxproj)

console.log('\n✓ Geschreven. Volgende stappen: npx cap sync  →  archiveren/bouwen  →  committen.')
