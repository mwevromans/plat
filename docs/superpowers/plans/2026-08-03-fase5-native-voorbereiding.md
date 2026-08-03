# Plat! Fase 5 — Native-voorbereiding (Capacitor) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development.

**Goal:** De repo volledig voorbereid op native builds (Capacitor 8, LMO-patroon): config, deep-link magic-link login (compile-safe), versiesync en een compleet stappenplan — zodat Mark op zijn eigen machine (Android SDK / Mac) direct kan bouwen.

**Architecture:** Zelfde webbuild in een native schil (B5.1/B5.2). Deep-link login geport van last-man-out: `authRedirect` per platform, PKCE in native, DeepLinkHandler die de code-uitwisseling doet. Native builds kunnen op deze server niet (geen Java/Xcode) — `npx cap add android/ios` (templategeneratie) proberen we wél; faalt dat, dan documenteren. Beslissingen B5.x.

## Global Constraints

- Nederlands identifiers/UI; JS + korte NL JSDoc; Conventional Commits NL; web-gedrag mag NIET veranderen (native-branches alleen actief onder Capacitor).
- Bundle-id **`nl.vroompies.plat`**, appName **`Plat!`**, webDir `dist`, custom URL-scheme `nl.vroompies.plat://login-callback` (B5.3: placeholder — vóór eerste store-submission nog wijzigbaar, daarna nooit meer; expliciet in docs vermelden).
- Versie 0.5.0 in laatste taak.

---

### Task 1: Capacitor-setup + deep-link login (compile-safe)

**Files:** Create: `capacitor.config.json`, `src/lib/native.js`, `src/components/DeepLinkHandler.jsx`, `scripts/sync-native-versie.mjs`. Modify: `package.json` (deps `@capacitor/core` `@capacitor/app` ^8; devDeps `@capacitor/cli` `@capacitor/android` `@capacitor/ios` ^8; scripts `cap:sync`, `release:native`), `src/lib/supabase.js` (native branch), `src/pages/Inloggen.jsx` (emailRedirectTo via authRedirect), `src/main.jsx` of `src/App.jsx` (DeepLinkHandler mounten binnen AuthProvider), `.gitignore` (native build-artefacten: `android/app/build/`, `ios/App/Pods/`, `*/public/` gegenereerde web-assets — zie LMO). Test: `src/lib/native.test.js`.

**Referentie (lees eerst, staat in de scratchpad-clone):** `/tmp/claude-0/-root-projects-plat-/68455f88-73c5-4004-9771-990f615d3137/scratchpad/last-man-out` → `src/lib/native.js`, `src/lib/supabase.js`, `src/components/DeepLinkHandler.jsx`, `capacitor.config.json`, `scripts/sync-native-versie.mjs`. Port de patronen; vereenvoudig waar Plat! minder nodig heeft (geen push-plugins in deze fase, dus `includePlugins` alleen `@capacitor/app`).

**Interfaces:**
- `src/lib/native.js`: `isNative` (Capacitor detectie, compile-safe zonder Capacitor: `window.Capacitor?.isNativePlatform?.() ?? false`), `authRedirect(pad='')` → web: `${window.location.origin}/${pad}`, native: `nl.vroompies.plat://login-callback?next=/${pad}`. TDD (web-case, native-case via gemockte window.Capacitor, pad-varianten).
- `supabase.js`: in native PKCE + `detectSessionInUrl: false` (exact LMO-patroon, zelfde commentaar-stijl); web ongewijzigd (geen options-object).
- `DeepLinkHandler.jsx`: luistert via `@capacitor/app` op `appUrlOpen`; bij URL met `login-callback`: `exchangeCodeForSession` met de code-param, daarna navigate naar `next` (default `/`). Alleen actief als isNative (anders null renderen zónder listener). Dynamische import van `@capacitor/app` zodat de web-bundle hem kan tree-shaken/niet laadt — volg LMO.
- `sync-native-versie.mjs`: port van LMO (leest package.json-versie, schrijft androidversie/iOS-versie in de native projecten; `--dry-run` support). Als `android/`/`ios/` er nog niet staan: script meldt dat netjes en eindigt met exit 0 (de mappen komen pas na `cap add` op Marks machine, of in Task 2 als het hier lukt).

**Steps:** referentiebestanden lezen → TDD native.js → overige bestanden → volle suite + lint + build (web-build MOET ongewijzigd slagen) → commit `feat: capacitor-fundament met deep-link login (native-voorbereiding)`.

---

### Task 2: Native projecten + docs + versie 0.5.0

**Files:** Attempt: `npx cap add android` en `npx cap add ios` (na `npm run build`; templategeneratie hoort zonder Java/Xcode te werken — als een van beide faalt: NIET forceren, uitkomst documenteren). Create: `docs/native-app.md`. Modify: `package.json` (0.5.0), `README.md` (native-sectie verwijst naar docs/native-app.md).

**docs/native-app.md — inhoud (baseer op de LMO-docs in de scratchpad-clone, samengevat en op Plat! toegesneden):**
1. Overzichtstabel (bundle-id incl. B5.3-waarschuwing dat hij vóór eerste submission nog te wijzigen is, appName, scheme, Capacitor-versies)
2. Vereisten (Android SDK / Mac+Xcode, Apple Developer €99/jr, Google Play $25 eenmalig)
3. Dagelijkse workflow (build → cap sync → open android/ios) + `release:native` versiesync
4. Deep-link login: hoe het werkt (3-stappen zoals LMO: authRedirect → PKCE → DeepLinkHandler), en de VEREISTE Supabase-configuratie: het custom scheme `nl.vroompies.plat://login-callback` toevoegen aan de Redirect URLs van het prod-project (GEBRUIKERSACTIE, kan ook door controller via Management API)
5. Store-voorbereiding: samenvatting van de LMO-lessen uit `docs/app-store-submission.md` (lees die in de clone): assets/screenshots, privacyverklaring-URL, Apple review-aandachtspunten (web-wrapper-risico → benoem native waarde), TestFlight/interne test eerst
6. Wat er bewust NIET in fase 5 zit: push-notificaties (fase 2-opzet LMO herbruikbaar), App Links/Universal Links (custom scheme volstaat voor v1)

**Steps:** cap add-poging (uitkomst in rapport en in docs verwerken; gegenereerde projecten committen als het lukt) → docs → versie/README → suite/lint/build → commit `feat: native projecten + docs` (of `docs: ...` als cap add faalde) + `chore: versie 0.5.0`.

---

## Acceptatie fase 5-prep

Web-app werkt exact als voorheen (suite groen, gedrag ongewijzigd); repo bevat alles wat Mark nodig heeft om op eigen machine `npm run build && npx cap sync && npx cap open android` te draaien; deep-link-loginpad aanwezig en gedocumenteerd.
