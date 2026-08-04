# Plat! Design-sprint — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development.

**Goal:** Volledige visuele identiteit uit `docs/design_handoff_plat/` implementeren: tokens, gedeelde componenten, alle schermen (mobiel-first + desktop), native iconen/splash — zonder wijziging van business-logica, routes of auth.

**HET SPECDOCUMENT is `docs/design_handoff_plat/README.md`** — elk taakonderdeel verwijst naar secties daarvan; bij twijfel wint dat README. De uitgepakte klikbare referentie staat op `/tmp/claude-0/-root-projects-plat-/68455f88-73c5-4004-9771-990f615d3137/scratchpad/design-prototype.html` (inline-styled HTML met exacte copy/markup — raadplegen per scherm, NIET kopiëren als productiecode).

## Global Constraints

- Restyling + layout ONLY: géén wijziging aan Supabase-queries (uitzondering B7.1 hieronder), RLS-aannames, routes, auth-flows of state-architectuur. `useAuth`/`useDialect`/lib-functies blijven zoals ze zijn.
- **B7.1 (Mark akkoord):** twee ADDITIEVE queries mogen: letterfilter (prefix-filter op `dialect_word`, nieuwe functie in `src/lib/woorden.js`) en woordenaantal per dialect op home (count-query). Bestaande functies onaangeraakt.
- **B7.2 (Mark akkoord):** design-elementen zonder datamodel WEGLATEN: IPA, tags, "Woord van de dag", "beantwoord door …", zekerheid-%, "Opslaan als concept", toggle "Ook opnemen in het woordenboek". Uitzonderingen: audio-knop op woorddetail wél als uitgegrijsde "binnenkort"-placeholder (README-instructie); AI-kader toont model + kosten i.p.v. zekerheid-%.
- Tokens UITSLUITEND uit `docs/design_handoff_plat/tokens.css`; niets toevoegen buiten deze tokens. Contrastregel: klei (#C8722F) nooit als knopvlak met witte tekst.
- Typografie: dialectwoorden ALTIJD Petrona; interface Instrument Sans; basis ≥16px, niets <13px; touch targets ≥44px, knoppen 48–56px.
- Copy exact uit de referentie overnemen ("Wat wilde geej wete?", "Kiek in dien mail", "’t Is onderweg", "Nog neet gevonge", "Doe mit", "Zoë zeggen ze 't", tagline "Hout ’t plat in laeve").
- Bestaande tests blijven groen; presentatie-asserties (bijv. statusKleur-tailwindklassen in status.test.js) mógen mee-evolueren met het design, maar de suite moet na elke taak volledig slagen.
- Fonts: Petrona (400–700 + italic) en Instrument Sans (400–600) — self-hosted via @fontsource (CSP/offline-vriendelijk, native-schil heeft geen Google-CDN nodig) tenzij dat conflicteert; anders Google Fonts-link. Kies en documenteer.
- Elke taak = één commit (`style:`-prefix waar het puur styling is, `feat:` waar componenten/queries bijkomen).
- Versie 0.6.0 in de laatste taak.

---

### Task 1: Tokens, fonts en basis
README-secties: "Design tokens", "Typografie", basis uit tokens.css.
**Files:** Modify `src/index.css` (import tokens ná tailwindcss; @theme + base + platfade), `index.html` (viewport-fit=cover; fontlading), `package.json` (@fontsource-variable of statische @fontsource-pakketten). Verifieer dat bestaande schermen niet stukklappen (suite + build); visuele basis: perkament-bg, inkt, Instrument Sans.
Commit: `style: design-tokens, fonts en basisstijl (Plat!-identiteit)`

### Task 2: Gedeelde componenten
README-secties: "Signatuur: de Maaslijn", statusbadge-tabel, spacing/radius, "Interactions".
**Files:** Create `src/components/ui/MaasLijn.jsx` (exact het SVG-pad uit README, stroke=currentColor, preserveAspectRatio none), `Woordmerk.jsx` ("Plat" Petrona 700 + klei-`!` rotate-4), `StatusBadge.jsx` (props status → mapping via lib/status.js-statussen; exacte bg/tekst/dot-kleuren uit README incl. ai-concept-variant), `Knop.jsx` (primair/secundair; pill radius-999, 48–56px, hover maasgroen-donker resp. zand), `Toggle.jsx` (toegankelijke switch, role="switch", aria-checked, 44px+ target), `Veld.jsx` (input/textarea-styling radius-veld, veld-rand, focus-state). Tests: MaasLijn (rendert path, aria-hidden), StatusBadge (juiste kleurklassen per status), Toggle (klik togglet aria-checked), Knop (variant-klassen). `src/lib/status.js`: statusKleur mag herschreven naar token-kleuren (test mee-updaten).
Commit: `feat: gedeelde design-componenten (MaasLijn, Woordmerk, StatusBadge, Knop, Toggle, Veld)`

### Task 3: Layout & navigatie
README-sectie: "Layout & navigatie" + "Native" punt 1-2.
**Files:** Modify `src/components/Layout.jsx`, `src/components/DialectNav.jsx` (presentatie vervangen; DialectNav wordt op mobiel de tabbar onderin met de 5 items — Beheer NIET in de tabbar; desktop ≥768px topbar), safe-area padding (`env(safe-area-inset-*)`), header met Woordmerk + dialect-chip ("Kessels ▾" → `/`). Mijn-tab = /mijn-aanvragen. Buiten dialect-context (bijv. /mijn-aanvragen) toont de tabbar de dialect-items van het laatst bezochte dialect NIET — kies de eenvoudigste nette oplossing (bijv. tabbar alleen binnen dialect-routes, header-navigatie elders) en documenteer. Bestaande DialectNav-tests updaten naar de nieuwe presentatie (zelfde zichtbaarheidslogica: Beheer-link op desktop alleen voor beheerders).
Commit: `style: nieuwe layout — mobiele tabbar, dialect-chip-header, desktop topbar`

### Task 4: Publieke schermen
README-secties: `/`, `/:dialect/woordenboek`, `/:dialect/woord/:slug`, `/:dialect/vertalingen`.
**Files:** Modify `src/pages/Home.jsx` (maasgroene dialectkaarten + woordenaantal (B7.1: nieuwe count-functie in lib/dialecten.js of woorden.js) + dashed-kaart naar dialect-aanvragen), `Woordenboek.jsx` (groet, zoekveld, letterfilter-chips (B7.1: nieuwe prefix-functie `getWoordenMetLetter` o.i.d. in lib/woorden.js; "Alle" = bestaand gedrag), teller, woordkaarten met MaasLijn, empty state "Nog neet gevonge" + CTA, paginering als pill-knoppen), `Woord.jsx` (maasgroene hero: terugknop, woord display-xl, uitgegrijsde audio-knop "binnenkort", brede MaasLijn; perkament-secties: betekenis, voorbeeldzin in zand-kaart "Zoë zeggen ze 't", herkomst indien etymology; "Aanvulling insturen"-knop → insturen-route), `Vertalingen.jsx` (kaarten: bronzin grijs, MaasLijn, vertaling Petrona 22 maasgroen, datum; secundaire CTA). B7.2 weglaten: IPA, tags, Woord-van-de-dag-label.
Commit: `style: publieke schermen (home, woordenboek, woorddetail, vertalingen)`

### Task 5: Auth-schermen
README-secties: `/:dialect/vertalen`, `/:dialect/insturen`, `/mijn-aanvragen`, `/dialect-aanvragen`, `/inloggen`.
**Files:** Modify `src/pages/Inloggen.jsx` (Woordmerk groot, "Doe mit", verstuurd-state "Kiek in dien mail" met envelop-tegel, adres vet, "Ander e-mailadres"-knop (reset naar formulier), resend-timer (простая 30s-teller, hergebruik bestaande verstuur-functie)), `Vertalen.jsx` (Veld-componenten, publiek-Toggle i.p.v. checkbox — zelfde state, bevestiging "’t Is onderweg"), `Insturen.jsx` (woord-input in Petrona, bevestiging "Dank je wel!"), `MijnAanvragen.jsx` (kaarten, StatusBadge, vertaling op #F3F7F5-vlak; B7.2: géén "beantwoord door"), `DialectAanvragen.jsx` (zelfde kaartstijl + StatusBadges). Login-prompts op auth-schermen: kaart + primaire knop.
Commit: `style: auth-schermen (inloggen, vertalen, insturen, aanvragenoverzichten)`

### Task 6: Beheer + platform (desktop-first)
README-secties: `/:dialect/beheer`, `/platform`; fidelity-uitzondering: kolombreedtes vrij.
**Files:** Modify `src/pages/Beheer.jsx`, `src/components/beheer/*.jsx`, `src/pages/Platform.jsx`, `src/components/BeheerGuard.jsx`/`PlatformGuard.jsx` (meldingen stylen). Desktop: maasgroene sidebar (Wachtrij mét tellerbadge = aantal pending, Woordenboek, Inzendingen; onderaan editienaam + beheerder-email), wachtrijkolom + detailpaneel; AI-voorstel in paars kader (concept-tokens, label "AI-voorstel · niet zichtbaar voor de aanvrager", knoppen "Overnemen in antwoord"/"Verwerpen" gemapt op bestaand vulgedrag incl. leermateriaal-uit-gedrag; model+kosten i.p.v. zekerheid-%). Antwoordveld in Petrona. Mobiel: tabs onder elkaar, tabel → kaartenlijst. B7.2 weglaten: IPA-velden, "Opslaan als concept", woordenboek-toggle. Bestaande functionaliteit (vertalen/afwijzen/goedkeuren/notificaties/AI-knop) exact behouden — alle beheer-tests blijven werken (updaten waar ze presentatie asserteren).
Commit: `style: beheerdersdashboard en platform in nieuw design`

### Task 7: Native assets + statusbar
README-sectie: "Native" punten 3-4 + acceptatie.
**Files:** Create `scripts/genereer-app-assets.mjs` (node + sharp: icon.png 1024×1024 en splash.png 2732×2732 per README-ontwerp: maasgroen vlak, "P!" Petrona wit met klei-lichte gekantelde !, Maaslijn #E5A063; splash met woordmerk + tagline; gebruik de meegeleverde Petrona-woff2 uit de handoff of @fontsource-bestanden — sharp kan SVG met embedded font-data rasteren), `resources/icon.png` + `resources/splash.png` (gegenereerd + gecommit), adaptive-icon-varianten indien @capacitor/assets die vraagt (icon-foreground/background). Run `npx @capacitor/assets generate` → uitrol naar android/ + ios/ (committen). `@capacitor/status-bar` dependency + aanroep in DeepLinkHandler-achtige native-only plek (dynamic import, alleen isNative; donkere tekst op perkament). Afsluiten met `npm run build && npx cap sync` (gegenereerde public/ blijft geïgnoreerd). Deep-link login NIET aanraken.
Commit: `feat: app-iconen en splash (programmatisch) + statusbar-styling`

### Task 8: Acceptatiecheck + versie
Loop ELK acceptatiecriterium uit het README na (routes/tests; Petrona overal op dialect; MaasLijn 3 toepassingen; tabbar+safe-area mobiel/niet desktop; badge-kleuren exact; minima tekst/knoppen; resources uitgerold) en schrijf het resultaat per criterium in het taakrapport. `package.json` 0.6.0; README.md kort design-vermelding.
Commit: `chore: versie 0.6.0 + acceptatiecheck design-sprint`

---

## Acceptatie
Zie README "Acceptatiecriteria" — rapportage per criterium is onderdeel van Task 8 én van de eindrapportage aan Mark.
