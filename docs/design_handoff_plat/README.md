# Handoff: Plat! — visuele identiteit & UI (editie Kessels)

Dit pakket bevat het complete UI-design voor Plat! plus implementatie-instructies.
Bedoeld voor Claude Code, werkend in de bestaande repo `mwevromans/plat`
(React 19 + Vite + Tailwind CSS v4 + Supabase + Capacitor 8).

## Overview

Plat! krijgt een volledige visuele identiteit: warm, lokaal, groot gezet
(toegankelijk voor 70-plussers), met het dialectwoord als typografische held en
de **Maas** (een vloeiende golflijn) als signatuur-motief. Kessels is een
*editie*: naam en accentkleur zijn per dialect instelbaar, niet hardcoded.

## About the design files

`design-reference.html` is een **HTML-designreferentie** (openen in een browser;
werkt offline). Het is een prototype dat de bedoelde look & behavior toont —
**geen productiecode om te kopiëren**. De taak is: deze designs **nabouwen in de
bestaande codebase** (React 19 + Tailwind v4), binnen de bestaande routes,
componenten en patronen. Verander géén business-logica, RLS-aannames of
Supabase-queries; dit is een restyling + layout-opdracht.

De referentie bevat (van boven naar beneden):
- **Turn 2 / 2a** — app-iconen, adaptive icon, splash, store-checklist
- **Turn 2 / 2b** — klikbaar mobiel prototype op de échte routes (dialectkiezer,
  vertalingen, vertalen, insturen, dialect-aanvragen, mijn aanvragen)
- **Turn 1 / 1a** — design system (kleuren, typografie, componenten, motief)
- **Turn 1 / 1b** — klikbaar mobiel prototype: woordenboek, woorddetail,
  vertaling aanvragen, mijn aanvragen, login, check-je-mail
- **Turn 1 / 1c** — desktop landingspagina (1440px)
- **Turn 1 / 1d** — desktop beheerdersdashboard (wachtrij, antwoordscherm met
  AI-voorstel, woordenboektabel)

## Fidelity

**High-fidelity.** Kleuren, typografie, spacing, radii en copy zijn definitief.
Pixel-perfect nabouwen met Tailwind-utilities op basis van de tokens hieronder.
Uitzonderingen (lofi, richting is leidend, exacte uitwerking vrij):
- het beheerdersdashboard mag qua kolombreedtes meebewegen met bestaande code;
- de landingspagina-footer en "hoe werkt het"-rij zijn indicatief.

## Design tokens (Tailwind v4)

`tokens.css` in dit pakket bevat het volledige `@theme`-blok. Kern:

| Token | Waarde | Gebruik |
|---|---|---|
| `--color-maasgroen` | `#14544E` | primary: knoppen, hero, sidebar, actieve nav |
| `--color-maasgroen-donker` | `#0E403B` | hover op primary |
| `--color-klei` | `#C8722F` | accent: Maaslijn, badges-dot, logo-! |
| `--color-klei-tekst` | `#9C531D` | klei als TEKST op lichte vlakken (AA) |
| `--color-klei-licht` | `#E5A063` | klei op donkere vlakken (Maaslijn op groen) |
| `--color-inkt` | `#201D19` | tekst |
| `--color-perkament` | `#FBF7EF` | app-achtergrond |
| `--color-zand` | `#EFE6D6` | secundaire vlakken, chips, infoblokken |
| `--color-concept` | `#6B5EA8` | AI-concept (alleen beheer-UI) |

Statusbadges (bg / tekst / dot):
- In behandeling: `#F5E7D3` / `#8A5218` / `#C8722F`
- Vertaald & Goedgekeurd: `#DDEAE5` / `#0E403B` / `#14544E`
- Afgewezen: `#F7DEDA` / `#8C2B1F` / `#B4514E`
- AI-concept (beheer): `#E9E5F5` / `#4B3F86` / `#6B5EA8`

**Contrastregel:** Klei (#C8722F) nooit als knopvlak met witte tekst; als tekst
op licht altijd `#9C531D`.

Spacing: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64.
Radius: 8 (klein) · 14 (invoervelden) · 20 (kaarten) · 999 (knoppen/pills/chips).
Schaduwen: `shadow-sm: 0 1px 2px rgba(32,29,25,.06)`,
`shadow-md: 0 8px 24px -12px rgba(32,29,25,.22)`.
Touch targets: minimaal 44px, knoppen 48–56px hoog.

## Typografie (Google Fonts)

- **Petrona** (400/500/600/700 + italic) — display én al het dialect. Elk
  dialectwoord staat ALTIJD in Petrona: dat is het visuele onderscheid
  NL-interface vs. dialect-inhoud.
- **Instrument Sans** (400/500/600) — alle interface-tekst.

Schaal: display-xl Petrona 600 56–60px (woorddetail) · display-l 34px
(paginatitels mobiel; 30px in krappe context) · kaart-woord 28px ·
body-l 18px · body 16–17px · label 13px semibold, letter-spacing .1em, caps.
Basis nooit onder 16px.

## Signatuur: de Maaslijn

Eén SVG-golfpad, drie toepassingen: (1) onderstreping van elk dialectwoord,
(2) sectie-scheider, (3) hero-motief. Maak er één React-component van:

```jsx
// <MaasLijn className="w-24 h-2 text-klei" /> — stroke = currentColor
<svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 9 C 30 1, 55 14, 85 7 S 140 1, 170 8 S 230 14, 260 5 S 290 4, 300 8"
        fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
</svg>
```

Kleur: `#C8722F` op licht, `#E5A063` op Maasgroen. Woordmerk: "Plat" in Petrona
700, de `!` in klei en 4–6° gekanteld (`inline-block rotate-[4deg]`).

## Screens / views

Alle schermen staan klikbaar in `design-reference.html`; hieronder per route de
kernbeslissingen. Copy overnemen zoals in de referentie (warm-persoonlijke toon:
"Wat wilde geej wete?", "Kiek in dien mail", "’t Is onderweg").

### Layout & navigatie (vervangt huidige Layout.jsx/DialectNav.jsx-presentatie)
- **Mobiel (<768px):** header met woordmerk links en dialect-chip rechts
  ("Kessels ▾" → naar dialectkiezer `/`). Vaste **tabbar onderin** met 5 items:
  Woordenboek · Vertalingen · Vertalen · Insturen · Mijn (= mijn-aanvragen /
  profiel). Items 56px hoog, actief = maasgroen + klei-dot, inactief `#9A9081`.
  Respecteer safe areas: `env(safe-area-inset-top/bottom)`.
- **Desktop (≥768px):** topbar (landing/publiek) zoals 1c; beheer krijgt een
  maasgroene sidebar zoals 1d. `max-w-3xl` mag omhoog naar wat het design toont.
- Beheer-tab NIET in de mobiele tabbar; beheer is desktop-first (route blijft
  bereikbaar).

### `/` — dialectkiezer (Home.jsx)
Titel "Kies je dialect". Per dialect een maasgroene kaart: naam (Petrona 28),
regio, woordenaantal, Maaslijn. Daaronder een dashed-border kaart "Staat jouw
dialect er niet bij?" → `/dialect-aanvragen`.

### `/:dialect/woordenboek` (Woordenboek.jsx)
Groet "Wat wilde geej wete?", zoekveld (radius 16, wit, icoon links),
horizontale letterfilter-rij (44px chips; "Alle" + letters), teller
"N van M woorden" met lijn. Woordkaarten: dialectwoord Petrona 28 + woordsoort
cursief, Maaslijn (82px), betekenis 17px. Empty state: "Nog neet gevonge" in
Petrona + CTA "Vraag vertaling aan". Bestaande paginering (Vorige/Volgende)
stylen als secundaire pill-knoppen.

### `/:dialect/woord/:slug` (Woord.jsx)
Maasgroene hero: terugknop, label "Woord van de dag" (indien van toepassing),
woord Petrona 56–60, IPA in monospace `#9CC0BA`, audio-afspeelknop **uitgegrijsd
op 42% opacity met label "binnenkort"**, brede Maaslijn. Daaronder op
perkament: "Nederlands · woordsoort" label + betekenis 21px; voorbeeldzin in
zand-kaart ("Zoë zeggen ze 't", zin in Petrona italic 24 + NL-vertaling);
tag-chips; herkomst-sectie indien `etymology`; onderaan "Aanvulling insturen"
(secundaire knop).

### `/:dialect/vertalingen` (Vertalingen.jsx)
Publieke historie als kaarten: bronzin klein grijs, Maaslijn 70px, vertaling
Petrona 22 maasgroen, datum 13px. Onderaan secundaire knop "Zelf iets laten
vertalen".

### `/:dialect/vertalen` (Vertalen.jsx)
Textarea "Tekst", textarea "Context — optioneel", **toggle** (geen checkbox)
"Mag in de publieke vertaalgeschiedenis" in een zand-vlak, primaire knop
"Versturen" (56px, full-width). Bevestiging: "’t Is onderweg" (Petrona 42,
maasgroen) + Maaslijn + knop naar mijn-aanvragen. Uitgelogd: bestaande
login-prompt, gestyled als kaart + primaire knop.

### `/:dialect/insturen` (Insturen.jsx)
Velden Woord (input in Petrona 22!), Nederlandse betekenis, Toelichting.
Bevestiging "Dank je wel!" + uitleg beoordeling.

### `/mijn-aanvragen` (MijnAanvragen.jsx)
Kaarten met dialectnaam als caps-label, statusbadge rechtsboven, bronzin,
bij `translated` de vertaling in Petrona 22 op `#F3F7F5`-vlak + "beantwoord
door …", bij `rejected` de reden in `#8C2B1F`. AI-concept-status is hier
NIET zichtbaar (alleen voor beheerders).

### `/dialect-aanvragen` (DialectAanvragen.jsx)
Formulier (naam/regio/motivatie) + lijst "Mijn dialect-aanvragen" met
statusbadges (In behandeling / Goedgekeurd / Afgewezen incl. reden).

### `/inloggen` (Inloggen.jsx)
Woordmerk groot, kop "Doe mit", uitleg magic-link, e-mailveld, primaire knop
"Stuur me de link". Verstuurd-state: envelop-icoon in zand-tegel (88px, radius
24), "Kiek in dien mail" (Petrona 40), het adres vet, secundaire knop "Ander
e-mailadres", resend-timer.

### `/:dialect/beheer` (Beheer.jsx + components/beheer/*) — desktop-first
Zoals 1d: maasgroene sidebar (Wachtrij mét teller-badge, Woordenboek,
Bijdragers/Inzendingen, Instellingen; onderaan editie + naam beheerder).
Wachtrij-kolom (~400px): kaarten met bronzin, aanvrager, tijd, statusbadge;
geselecteerde kaart maasgroene rand. Detailpaneel: aanvraag-kop, **AI-voorstel
in paars kader** (`#F5F3FB` bg, `#C7BEE6` rand, label "AI-voorstel · niet
zichtbaar voor de aanvrager", zekerheid-%, knoppen "Overnemen in antwoord" /
"Verwerpen" — alleen tonen als er een concept is), antwoordveld in Petrona 34,
voorbeeldzin + IPA-velden, toggle "Ook opnemen in het woordenboek",
actieknoppen (Antwoord versturen / Opslaan als concept / Overslaan).
Woordenboektabel: kolommen Dialect (Petrona 21) / Nederlands / Bijgewerkt /
Status. Op mobiel: tabs onder elkaar, tabel wordt kaartenlijst.

### `/platform` (Platform.jsx)
Zelfde beheer-stijl: dialect-aanvragen als kaarten met Goedkeuren (primair) /
Afwijzen (secundair), dialectenlijst als tabel. Lofi — bestaande structuur
behouden, tokens toepassen.

## Interactions & behavior

- Paginatransitie: fade-in + 6px translateY, 250ms ease (`platfade` in de
  referentie). Geen andere animaties.
- Hover: primair → maasgroen-donker; kaarten → klei-rand; secundair → zand-bg.
- Focus: zichtbaar, `outline: 3px solid rgba(200,114,47,.35); outline-offset: 2px`.
- Disabled: opacity .5 (bestaand patroon behouden).
- Laden: `Laden.jsx` stylen als gecentreerde Maaslijn-animatie of simpele
  tekst in `#8A7F6C`; geen spinner-bibliotheek toevoegen.
- Links: kleur maasgroen, hover klei-tekst (`#9C531D`).

## State management

Geen nieuwe state-architectuur. Bestaande hooks/contexts (`useAuth`,
`useDialect`) en data-flows blijven; alleen presentatie verandert. De
publiek-toggle vervangt de bestaande `isPublic`-checkbox (zelfde state).

## Native (Capacitor) — mobiel écht native laten voelen

1. **Safe areas**: `viewport-fit=cover` in `index.html`; padding via
   `env(safe-area-inset-*)` op header en tabbar.
2. **Tabbar** onderin alleen op mobiel; verbergen op desktop-breakpoint.
3. **Iconen & splash**: genereer met `@capacitor/assets` vanuit
   `resources/icon.png` (1024×1024) en `resources/splash.png` (2732×2732).
   Ontwerp: zie 2a — Maasgroen `#14544E` vlak, "P!" in Petrona 700 wit met
   klei-lichte `!` (6° gekanteld), Maaslijn eronder in `#E5A063`. Onder 60px
   géén Maaslijn. Android adaptive: foreground = P!+lijn binnen 66% safe zone,
   background = effen `#14544E`, monochrome laag = P! in één kleur.
   Splash: woordmerk "Plat!" gecentreerd + Maaslijn + tagline
   "Hout ’t plat in laeve", geen spinner.
   **Maak deze PNG's programmatisch** (bijv. met een klein node-script +
   sharp/canvas, of exporteer uit de referentie-HTML) — geen externe assets nodig.
4. **Status bar**: donkere tekst op perkament (`Style.Light` equivalent);
   overweeg `@capacitor/status-bar`.
5. Bestaande deep-link login (docs/native-app.md) niet aanraken.
6. Store-checklist (zie 2a): icoon 1024/512, feature graphic 1024×500,
   screenshots, privacyverklaring-URL als publieke route, testaccount voor
   Apple-review. Bundle-id `nl.vroompies.plat` is placeholder (B5.3) — niet in
   deze taak wijzigen.

## Volgorde van implementatie (aanbevolen)

1. `tokens.css` → importeren in `src/index.css` (Tailwind v4 `@theme`);
   Google Fonts (Petrona + Instrument Sans) laden; body-basis: perkament-bg,
   inkt-tekst, Instrument Sans, 16px+.
2. Gedeelde componenten: `MaasLijn`, `Woordmerk`, `StatusBadge` (mapping op
   `lib/status.js`), `Knop` (primair/secundair), veld-styling, `Toggle`.
3. Layout: mobiele tabbar + header met dialect-chip; desktop topbar; safe areas.
4. Publieke schermen: woordenboek → woorddetail → vertalingen → home/kiezer.
5. Auth-schermen: inloggen, check-je-mail, vertalen, insturen, mijn-aanvragen,
   dialect-aanvragen.
6. Beheer (desktop) + platform.
7. Native: iconen/splash genereren, status bar, `npm run build && npx cap sync`.
8. Check: WCAG AA contrast, focus-states overal zichtbaar, touch targets ≥44px,
   bestaande tests (`npm test`) blijven groen.

## Acceptatiecriteria

- Alle bestaande routes werken ongewijzigd; geen regressie in tests.
- Dialectwoorden staan overal in Petrona; interface in Instrument Sans.
- Maaslijn-component wordt op alle drie de manieren gebruikt.
- Mobiel heeft een tabbar met safe-area-padding; desktop niet.
- Statusbadges volgen exact de kleuren hierboven; AI-concept alleen in beheer.
- Geen enkele tekst onder 13px; body ≥16px; knoppen ≥48px hoog.
- Iconen + splash staan in `resources/` en zijn door `@capacitor/assets`
  uitgerold naar `android/` en `ios/`.

## Files

- `README.md` — dit document
- `tokens.css` — Tailwind v4 `@theme`-blok, klaar om te importeren
- `design-reference.html` — klikbare designreferentie (offline, alle schermen)
- `PROMPT.md` — kant-en-klare startprompt voor de Claude Code-sessie

## Placeholders / voorbehoud

De Kesselse voorbeeldcontent (betekenissen, voorbeeldzinnen, IPA bij Sjoën,
Vastenaovend, Klaor, Kroët, Petat, Kalle) is plausibel ingevuld maar **niet
geverifieerd** — niet als seed-data in de database zetten zonder controle door
een dialectkenner.
