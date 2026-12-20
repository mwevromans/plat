# Native app (Capacitor) — setup & deep-link login

> Fase 5 van de dialect-app: de bestaande Vite/React-webbuild draait in een
> native schil (Capacitor 8) voor iOS en Android. De web-versie blijft
> ongewijzigd — de app is puur een schil om `dist/`.

---

## 1. Overzicht

| | Waarde |
|---|---|
| App-id / bundle-id | `nl.vroompies.plat` ⚠️ **placeholder — nog te wijzigen vóór de eerste store-submission** (zie B5.3 in `docs/superpowers/plans/`); eenmaal ingediend bij Apple/Google ligt de bundle-id vast |
| App-naam | `Plat!` |
| Web-output (`webDir`) | `dist` |
| Custom URL-scheme | `nl.vroompies.plat://login-callback` |
| Capacitor | core/cli/android/ios `8.7.x`, `@capacitor/app` `8.1.x` |

De native projecten (`android/`, `ios/`) staan in de repo. Gegenereerde
build-artefacten en de gekopieerde web-assets (`**/public`) zijn ge-`.gitignore`-d
(zowel via de root-`.gitignore` als de `.gitignore`-bestanden die `cap add` zelf
in `android/` en `ios/` heeft aangemaakt) en worden opnieuw aangemaakt door
`cap sync`.

## 2. Vereisten

- **Android**: Android Studio + Android SDK (Linux/Mac/Windows). Geen Apple-
  account nodig; publiceren op Google Play kost eenmalig **$25**.
- **iOS**: een **Mac met Xcode** — bouwen, signen en simulator/device-runs
  kunnen niet zonder. Signing vereist een **Apple Developer-account (€99/jaar)**.

Dit sandbox-environment heeft geen Java/Android SDK en geen Xcode; de
templategeneratie (`npx cap add`) heeft dat ook niet nodig en is hier al
gedaan. Bouwen/draaien gebeurt op Mark's machine.

## 3. Dagelijkse workflow

```bash
npm run build           # Vite → dist/
npx cap sync            # kopieert dist/ naar android/ & ios/ + update plugins
npx cap open android    # opent Android Studio   (Android SDK vereist)
npx cap open ios        # opent Xcode            (Mac vereist)
```

Vóór een store-build (of gewoon om de versies gelijk te trekken met
`package.json`):

```bash
npm run release:native   # scripts/sync-native-versie.mjs — zet versionName/
                          # MARKETING_VERSION op de package.json-versie en hoogt
                          # versionCode/CURRENT_PROJECT_VERSION met 1 op
npx cap sync
```

Draai dit vóór het archiveren/bouwen, niet erna — anders wijkt de store-versie
af van wat de footer (`v{__APP_VERSION__}`) in de webbuild toont.

## 4. Deep-link login

In de browser handelt `supabase-js` de magic-link-URL automatisch af. In de
native schil komt de link niet binnen als pagina maar als **deep link**;
daarvoor is er losse code:

1. `src/lib/native.js` → `authRedirect(pad)` kiest de redirect per platform:
   web blijft `<origin>/<pad>`, native wordt
   `nl.vroompies.plat://login-callback?next=/<pad>`. Login/registratie geven
   deze waarde door als `emailRedirectTo`.
2. Supabase-auth gebruikt **PKCE** in de native flow.
3. `src/components/DeepLinkHandler.jsx` luistert via `@capacitor/app` op
   `appUrlOpen`, wisselt de `code` in voor een sessie
   (`exchangeCodeForSession`) en navigeert naar `next`.

Native-registratie van het scheme staat in de repo, maar let op: `cap add`
zet dit **niet** automatisch op basis van de `appId` — het scheme is
handmatig toegevoegd aan beide gegenereerde projecten:
- **Android** — `android/app/src/main/AndroidManifest.xml`: een tweede
  `intent-filter` op `MainActivity` voor `android:scheme="nl.vroompies.plat"`,
  `android:host="login-callback"`.
- **iOS** — `ios/App/App/Info.plist`: `CFBundleURLTypes` met
  `CFBundleURLSchemes = ["nl.vroompies.plat"]`.

⚠️ Wijzigt de bundle-id/scheme later (bijv. bij de B5.3-cutover), dan moeten
al deze plekken mee-veranderen — een `cap add`/`cap sync` doet dat niet voor
je:
- **Android** — `android/app/src/main/AndroidManifest.xml`: de tweede
  `intent-filter` (`android:scheme`/`android:host`, zie boven).
- **Android** — `android/app/build.gradle`: `applicationId` én `namespace`.
- **Android** — `android/app/src/main/res/values/strings.xml`:
  `custom_url_scheme`.
- **iOS** — `ios/App/App/Info.plist`: `CFBundleURLTypes` /
  `CFBundleURLSchemes` (zie boven).
- **Beide** — `capacitor.config.json`: `appId`.
- **Beide** — `src/lib/native.js`: het scheme in `authRedirect` (`'nl.vroompies.plat'`).
- **Supabase** — de redirect-allowlist van zowel het prod- als het
  test-project (zie hieronder): oude scheme verwijderen, nieuwe toevoegen.

### Supabase-configuratie (al geregeld)

Het deep link moet in de Supabase **Redirect URL allow-list** staan, anders
valt de auth terug op `site_url` (een gewone webpagina) en werkt inloggen in
de app niet. **Dit is al gedaan**: `nl.vroompies.plat://login-callback*` staat
in de allowlist van zowel het test- als het prod-Supabase-project. Geen
verdere actie nodig.

## 5. Store-voorbereiding

Samenvatting van de belangrijkste lessen uit een eerdere, vergelijkbare
Capacitor-app-submission — niet 1-op-1 van toepassing, maar goed om vooraf te
kennen:

- **Assets**: screenshots per verplicht formaat (iPhone 6.7"-slot voor Apple,
  featured graphic + icoon voor Play Console); een privacyverklaring-**URL**
  is verplicht bij beide stores (aparte publieke route, geen auth-guard).
- **Apple-review — web-wrapper-risico**: reviewers zijn kritisch op apps die
  "gewoon een website in een WebView" lijken. Trek expliciet de native
  meerwaarde: deep-link login (opent ín de app, niet in de browser), en waar
  van toepassing eigen navigatie/gedrag die alleen in de schil zit. Zorg dat de
  reviewer een werkend testaccount + duidelijke instructies krijgt (login-mail
  moet aantoonbaar aankomen — een eerdere submission is hierop afgewezen omdat
  de build tegen het verkeerde Supabase-project was gecompileerd).
- **Eerst intern testen, dan pas indienen**: TestFlight (iOS) resp. closed
  testing (Play Console — voor nieuwe persoonlijke developer-accounts
  verplicht: 12 testers, 14 aaneengesloten dagen) vóórdat er voor productie
  wordt ingediend. Reken deze doorlooptijd (vooral Play's 14 dagen) mee in de
  planning.
- **Taal/framing**: check store-teksten op woorden die een verkeerde
  contentclassificatie kunnen triggeren (bijv. spel-/competitietaal die op
  gokken kan lijken) — check dit vooraf, niet pas na een afwijzing.

Dit hoofdstuk wordt aangevuld zodra Plat! daadwerkelijk wordt ingediend
(screenshots, definitieve bundle-id, omschrijvingen, age rating).

## 6. Bewust niet in fase 5

- **Push-notificaties** — geen scope in fase 5. Een eerdere Capacitor-app in
  dit ecosysteem heeft dit al opgezet (FCM voor Android, APNs voor iOS,
  server-side cron-trigger); dat kan als referentie dienen mocht Plat! dit
  later willen.
- **App Links / Universal Links** — het custom scheme (`nl.vroompies.plat://`)
  volstaat voor v1. Https-deep-links die terugvallen op het web vereisen
  domeinverificatie (`assetlinks.json` / `apple-app-site-association`) en
  signing-gegevens die er nu nog niet zijn; uit te stellen tot na de eerste
  release.
