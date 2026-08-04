// Genereert de native app-iconen en de splash-afbeelding programmatisch met
// sharp, vanuit de design-tokens (docs/design_handoff_plat/tokens.css) en het
// Petrona-lettertype. Geen externe/handgemaakte assets nodig.
//
// Waarom paden i.p.v. <text>: @fontsource levert alleen woff2, en sharp
// rasterized SVG via librsvg — dat kan geen @font-face laden (alleen fonts die
// op het systeem geïnstalleerd staan). We halen daarom de glyph-outlines van
// "P", "l", "a", "t" en "!" zelf uit het Petrona-woff2 met fontkit (leest
// woff2 direct, in tegenstelling tot opentype.js dat alleen ttf/otf/woff kan)
// en zetten die om in SVG-<path>-elementen. Dat is font-onafhankelijk voor
// librsvg en dus robuust.
//
// Output (zie docs/design_handoff_plat/README.md, "Native" §3):
//   resources/icon-only.png                 1024×1024
//   resources/splash.png                    2732×2732
//   resources/android/icon-foreground.png   1024×1024, transparant
//   resources/android/icon-background.png   1024×1024, effen maasgroen
//   resources/android/icon-monochrome.png   1024×1024, één kleur (bonus —
//     zie opmerking onderaan: @capacitor/assets@8 rolt dit (nog) niet uit)
//
// Bestandsnamen zijn NIET "icon.png" zoals de taakomschrijving losjes
// suggereerde: @capacitor/assets (Custom Mode) verwacht letterlijk
// `icon-only.png` in resources/ — gecontroleerd in
// node_modules/@capacitor/assets/dist/project.js na installatie.
//
// Run: node scripts/genereer-app-assets.mjs

import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import * as fontkitModule from 'fontkit'

// fontkit is CommonJS; onder Node-ESM komt de echte module soms op
// `.default` terecht i.p.v. als namespace-exports.
const fontkit = fontkitModule.default ?? fontkitModule

// --- Design tokens (docs/design_handoff_plat/tokens.css) --------------------
const MAASGROEN = '#14544E'
const KLEI_LICHT = '#E5A063' // klei op donkere vlakken (tokens.css regel 12)
const PERKAMENT = '#FBF7EF' // "wit" op maasgroen (Woordmerk.jsx `licht`-variant)
const MAASGROEN_MIST = '#9CC0BA' // subtekst op maasgroen (tokens.css regel 9)

// Maaslijn-pad: 1:1 overgenomen uit src/components/ui/MaasLijn.jsx
// (viewBox 0 0 300 14) zodat het icoon-motief exact het in-app motief volgt.
const MAASLIJN_D = 'M0 9 C 30 1, 55 14, 85 7 S 140 1, 170 8 S 230 14, 260 5 S 290 4, 300 8'
const MAASLIJN_VB_W = 300
const MAASLIJN_VB_H = 14

// De README specificeert 6° voor het logo-uitroepteken (Woordmerk.jsx zelf
// gebruikt 4° omdat dat in lopende tekst subtieler oogt) — voor de
// appiconen/splash volgen we de README-tekst letterlijk.
const UITROEPTEKEN_KANTELING = 6

const pad = (p) => new URL(p, import.meta.url)
const boldFont = fontkit.openSync(pad('../node_modules/@fontsource/petrona/files/petrona-latin-700-normal.woff2'))
// Tagline is dialecttekst → Petrona (tokens.css: "--font-display ... AL het
// dialect"), maar niet zo zwaar als het woordmerk.
const taglineFont = fontkit.openSync(pad('../node_modules/@fontsource/petrona/files/petrona-latin-500-normal.woff2'))

// --- Tekst → glyph-outlines --------------------------------------------------

// Vermenigvuldigt elk getal in een SVG-pad-`d`-string met `factor` (hier:
// 1/unitsPerEm), commandoletters ongemoeid latend.
function schaalPad(d, factor) {
  return d.replace(/-?\d*\.?\d+(?:[eE][-+]?\d+)?/g, (getal) => String(Number(getal) * factor))
}

// Layout op fontSize=1 ("em"-eenheden); de aanroeper schaalt zelf. Faalt hard
// bij ligaturen (glyph-aantal ≠ tekenaantal) i.p.v. iets verkeerds te tekenen.
function layoutText(font, text) {
  const run = font.layout(text)
  if (run.glyphs.length !== text.length) {
    throw new Error(
      `Onverwachte glyph-shaping voor "${text}" (${run.glyphs.length} glyphs voor ${text.length} tekens).`,
    )
  }
  const scale = 1 / font.unitsPerEm
  let penX = 0
  const items = run.glyphs.map((glyph, i) => {
    const pos = run.positions[i]
    const item = {
      char: text[i],
      // toSVG() geeft het pad in ruwe fonteenheden (0..~unitsPerEm) — die
      // zelfde 1/unitsPerEm-schaal toepassen op de padcoördinaten zelf, zodat
      // pad, penX/penY en bbox allemaal in dezelfde "em"-eenheid staan en er
      // verderop precies één schaalfactor (fontSizePx) nodig is.
      d: schaalPad(glyph.path.toSVG(), scale),
      penX: (penX + (pos.xOffset || 0)) * scale,
      penY: (pos.yOffset || 0) * scale,
      bbox: {
        minX: glyph.bbox.minX * scale,
        maxX: glyph.bbox.maxX * scale,
        minY: glyph.bbox.minY * scale,
        maxY: glyph.bbox.maxY * scale,
      },
    }
    penX += pos.xAdvance
    return item
  })
  const minX = Math.min(...items.map((it) => it.penX + it.bbox.minX))
  const maxX = Math.max(...items.map((it) => it.penX + it.bbox.maxX))
  const minY = Math.min(...items.map((it) => it.penY + it.bbox.minY))
  const maxY = Math.max(...items.map((it) => it.penY + it.bbox.maxY))
  return { items, minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY }
}

// Tekent een gelayoute tekst (uit layoutText) gecentreerd op (cx, cy), op
// fontSizePx. `colorFor`/`rotateFor` (optioneel) bepalen kleur/kanteling per
// teken — voor het klei-lichte, gekantelde uitroepteken.
function renderGlyphGroup(layout, fontSizePx, { cx, cy, colorFor, rotateFor }) {
  const s = fontSizePx
  const midX = (layout.minX + layout.maxX) / 2
  const midY = (layout.minY + layout.maxY) / 2
  const originX = cx - s * midX
  const originY = cy + s * midY // y-flip: font-units zijn y-omhoog, SVG is y-omlaag

  const groups = layout.items.map((it, i) => {
    const gx = originX + s * it.penX
    const gy = originY - s * it.penY
    const color = colorFor(it.char, i)
    const rotateDeg = rotateFor ? rotateFor(it.char, i) : 0
    // Rotatie wordt vóór de spiegelende buiten-transform toegepast: door de
    // y-flip keert de rotatiezin om, dus compenseren we met het tegengestelde
    // teken zodat het eindresultaat in beeldruimte +rotateDeg (kloksgewijs) is.
    const localCx = (it.bbox.minX + it.bbox.maxX) / 2
    const localCy = (it.bbox.minY + it.bbox.maxY) / 2
    const inner = rotateDeg
      ? `<g transform="rotate(${-rotateDeg} ${localCx} ${localCy})"><path d="${it.d}" fill="${color}"/></g>`
      : `<path d="${it.d}" fill="${color}"/>`
    return `<g transform="translate(${gx} ${gy}) scale(${s} ${-s})">${inner}</g>`
  })
  return groups.join('')
}

// stroke-width=3 is de eigen waarde uit MaasLijn.jsx (viewBox 300×14): omdat
// de nested <svg> hieronder uniform van viewBox naar `width`×`height` schaalt,
// schaalt die stroke vanzelf mee — een aparte pixel-afgeleide strokeWidth zou
// dubbel schalen (bug: gaf een dikke balk i.p.v. een golflijn).
function maaslijnSvg({ cx, y, width, color }) {
  const height = (width / MAASLIJN_VB_W) * MAASLIJN_VB_H
  const x = cx - width / 2
  return `<g transform="translate(${x} ${y})"><svg width="${width}" height="${height}" viewBox="0 0 ${MAASLIJN_VB_W} ${MAASLIJN_VB_H}"><path d="${MAASLIJN_D}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/></svg></g>`
}

// Bouwt het "woordmerk + Maaslijn"-blok (gedeeld door icoon, adaptive
// foreground en splash) en schaalt het zodat het binnen `box` × `box` (een
// vierkant) past — zo blijft de verhouding woordmerk/Maaslijn/marge overal
// gelijk, ongeacht canvasgrootte. Layout gebeurt met de bovenkant van het
// blok op y=0; de aanroeper verticaal centreert zelf met `totaalHoogtePx`.
function componeerWoordmerkBlok(tekst, { cx, box }) {
  const layout = layoutText(boldFont, tekst)
  // Referentieverhoudingen op fontSize = 1 ("em"): Maaslijn iets smaller dan
  // de inkt-breedte van de tekst, met een kleine adem-ruimte ertussen.
  const maaslijnBreedteEm = layout.width * 0.85
  const maaslijnHoogteEm = (maaslijnBreedteEm / MAASLIJN_VB_W) * MAASLIJN_VB_H
  const gapEm = layout.height * 0.22
  const blokBreedteEm = Math.max(layout.width, maaslijnBreedteEm)
  const blokHoogteEm = layout.height + gapEm + maaslijnHoogteEm

  const fontSizePx = Math.min(box / blokBreedteEm, box / blokHoogteEm)
  const inkHoogtePx = layout.height * fontSizePx
  const gapPx = gapEm * fontSizePx
  const maaslijnBreedtePx = maaslijnBreedteEm * fontSizePx

  return {
    fontSizePx,
    totaalHoogtePx: inkHoogtePx + gapPx + (maaslijnBreedtePx / MAASLIJN_VB_W) * MAASLIJN_VB_H,
    tekstSvg: renderGlyphGroup(layout, fontSizePx, {
      cx,
      cy: inkHoogtePx / 2,
      colorFor: (ch) => (ch === '!' ? KLEI_LICHT : PERKAMENT),
      rotateFor: (ch) => (ch === '!' ? UITROEPTEKEN_KANTELING : 0),
    }),
    maaslijnSvg: maaslijnSvg({
      cx,
      y: inkHoogtePx + gapPx,
      width: maaslijnBreedtePx,
      color: KLEI_LICHT,
    }),
  }
}

function svgDocument(size, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`
}

async function renderPng(svg, size, outUrl) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(fileURLToPath(outUrl))
}

// --- Assets ------------------------------------------------------------------

const ICOON_MAAT = 1024
const SPLASH_MAAT = 2732

// Centreert een woordmerkblok verticaal in `canvasHoogte` door de svg-groepen
// (die met de bloktop op y=0 zijn gelayout) in een verplaatste <g> te wikkelen.
function centreerVerticaal(blok, canvasHoogte) {
  const cyTop = (canvasHoogte - blok.totaalHoogtePx) / 2
  return `<g transform="translate(0 ${cyTop})">${blok.tekstSvg}${blok.maaslijnSvg}</g>`
}

async function genereerIconOnly() {
  // Vult het hele vlak (iOS/Android passen de maskering zelf toe) en toont
  // "P!" + Maaslijn ruim gecentreerd — geen safe-zone-beperking nodig zoals
  // bij de Android-adaptive-foreground.
  const box = ICOON_MAAT * 0.66
  const cx = ICOON_MAAT / 2
  const blok = componeerWoordmerkBlok('P!', { cx, box })
  const svg = svgDocument(
    ICOON_MAAT,
    `<rect width="${ICOON_MAAT}" height="${ICOON_MAAT}" fill="${MAASGROEN}"/>${centreerVerticaal(blok, ICOON_MAAT)}`,
  )
  await renderPng(svg, ICOON_MAAT, new URL('../resources/icon-only.png', import.meta.url))
}

async function genereerAndroidAdaptive() {
  // Achtergrond: effen maasgroen, geen inhoud (Android tekent foreground erover).
  const achtergrond = svgDocument(ICOON_MAAT, `<rect width="${ICOON_MAAT}" height="${ICOON_MAAT}" fill="${MAASGROEN}"/>`)
  await renderPng(achtergrond, ICOON_MAAT, new URL('../resources/android/icon-background.png', import.meta.url))

  // Voorgrond: transparant, "P!" + Maaslijn binnen de 66%-safe-zone (README).
  const box = ICOON_MAAT * 0.66
  const cx = ICOON_MAAT / 2
  const blok = componeerWoordmerkBlok('P!', { cx, box })
  const gecentreerd = centreerVerticaal(blok, ICOON_MAAT)
  const voorgrond = svgDocument(ICOON_MAAT, gecentreerd)
  await renderPng(voorgrond, ICOON_MAAT, new URL('../resources/android/icon-foreground.png', import.meta.url))

  // Monochrome laag (bonus, zie kop-commentaar): identiek aan de voorgrond,
  // maar alle kleuren naar zwart — Android tint deze laag zelf met de
  // systeemkleur (themed icons, Android 13+).
  const mono = gecentreerd.replace(new RegExp(KLEI_LICHT, 'g'), '#000000').replace(new RegExp(PERKAMENT, 'g'), '#000000')
  const monoSvg = svgDocument(ICOON_MAAT, mono)
  await renderPng(monoSvg, ICOON_MAAT, new URL('../resources/android/icon-monochrome.png', import.meta.url))
}

async function genereerSplash() {
  const cx = SPLASH_MAAT / 2
  const box = SPLASH_MAAT * 0.42
  const blok = componeerWoordmerkBlok('Plat!', { cx, box })
  const taglineFontSizePx = SPLASH_MAAT * 0.028
  const taglineGapPx = SPLASH_MAAT * 0.035
  const totaalHoogte = blok.totaalHoogtePx + taglineGapPx + taglineFontSizePx
  const cyTop = (SPLASH_MAAT - totaalHoogte) / 2

  const taglineLayout = layoutText(taglineFont, 'Hout ’t plat in laeve')
  const taglineCy = cyTop + blok.totaalHoogtePx + taglineGapPx + taglineFontSizePx / 2
  const taglineSvg = renderGlyphGroup(taglineLayout, taglineFontSizePx, {
    cx,
    cy: taglineCy,
    colorFor: () => MAASGROEN_MIST,
  })

  const svg = svgDocument(
    SPLASH_MAAT,
    `<rect width="${SPLASH_MAAT}" height="${SPLASH_MAAT}" fill="${MAASGROEN}"/><g transform="translate(0 ${cyTop})">${blok.tekstSvg}${blok.maaslijnSvg}</g>${taglineSvg}`,
  )
  await renderPng(svg, SPLASH_MAAT, new URL('../resources/splash.png', import.meta.url))
}

mkdirSync(new URL('../resources/android', import.meta.url), { recursive: true })
await genereerIconOnly()
await genereerAndroidAdaptive()
await genereerSplash()

console.log('✓ resources/icon-only.png, resources/android/icon-{foreground,background,monochrome}.png, resources/splash.png geschreven.')
console.log('  Let op: @capacitor/assets@8 rolt icon-monochrome.png (nog) niet automatisch uit (zie scriptkop).')
