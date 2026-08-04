# Nachtsprint 2026-08-03 — zelfstandig genomen beslissingen

Mark gaf opdracht om fases 2–5 zelfstandig door te bouwen ("go for it"), met documentatie van alle keuzes en een eindpresentatie. Dit log houdt elke zelfstandig genomen beslissing bij, met motivering.

## Proces

- **B0.1** Zelfde werkwijze als fase 1: plan per fase → subagent-driven development (implementer + reviewer per taak) → eindreview per fase → merge naar `main` → migratie draaien op test én prod → push (auto-deploy Vercel).
- **B0.2** Snellere plannen dan fase 1: exacte interfaces en kritieke code (SQL, API-endpoints) verbatim in het plan; UI-taken als precieze gedragsspecificatie voor een capabeler implementatiemodel. Motivering: vier fases in één nacht; fase-1-stijl volledig uitgeschreven code per taak is te traag, kwaliteit wordt bewaakt door dezelfde reviewpoorten.

## Fase 2 — vertaalwachtrij + beheer + e-mail

- **B2.1** Geen nieuwe migratie nodig: het fase-1-schema dekt alles al (translation_requests, word_submissions, RLS-policies voor eigen aanvragen, publieke historie en beheer).
- **B2.2** E-mail via Resend vanuit één Vercel-function `api/notificatie.js`, aangeroepen fire-and-forget vanuit de client ná een geslaagde insert/statuswijziging. Motivering: eenvoudigste betrouwbare-genoeg opzet voor v1 (LMO-patroon met serverless functions); een database-webhook kan later. De function verifieert server-side (service role) dat de aanvraag echt bestaat en leidt e-mailadressen zelf af — de client kan dus geen willekeurige mails triggeren.
- **B2.3** Zonder `RESEND_API_KEY` (nog niet aanwezig): notificaties worden overgeslagen met een server-log, de app werkt volledig; statussen zijn altijd in-app zichtbaar. GEBRUIKERSACTIE: Resend-account + key + domein, en env-vars in Vercel (`RESEND_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- **B2.4** Afzender tijdelijk `onboarding@resend.dev` (werkt zonder domeinverificatie, alleen naar het eigen Resend-accountadres) tot er een eigen domein is. GEBRUIKERSACTIE: eigen domein verifiëren in Resend.
- **B2.5** E-mail in dev/lokaal: Vite heeft geen serverless runtime; notificaties doen dan niets (fetch naar /api faalt stil). Bewust geaccepteerd voor v1.
- **B2.6** Navigatie per dialect als sub-navigatie binnen de dialect-routes: Woordenboek · Vertalingen (publieke historie) · Vertalen (aanvraag) · Insturen (woord), plus Beheer-tab alleen zichtbaar voor beheerders van dat dialect.
- **B2.7** `useAuth` breidt uit met `beheerderVan` (lijst dialect-ids uit `dialect_admins`) en `isPlatformAdmin`; platform-admins zien overal de Beheer-tab (consistent met `is_dialect_admin()`-fallback in de database).
- **B2.8** Goedkeuren van een woord-inzending maakt direct een woord aan (met slugify), zet de inzending op approved en koppelt `word_id` — zelfde gedrag als de oude Kessels-app.
- **B2.9** `training_eligible` standaard aangevinkt in het goedkeurformulier (spec: bewust door beheerder gezet, default aan bij goedkeuren — gedrag uit de oude Kessels-app).

## Fase 3 — AI-testmodus

- **B3.1** Aparte tabellen `ai_drafts` (concept per aanvraag, admin-only RLS) en `ai_calls` (kostenlog) in migratie 0002. Motivering: kolom-level geheimhouding op translation_requests is fragiel; een aparte tabel maakt de RLS-grens hard (spec §4 noemde een kolom; dit is een bewuste verbetering).
- **B3.2** Provider-abstractie server-side in `api/ai-draft.js`: `ANTHROPIC_API_KEY` aanwezig → Claude API; anders `AI_ENDPOINT_URL` (OpenAI-compatible, bijv. lokale Ollama) → die; geen van beide → nette foutmelding in het beheerscherm. Model via env `AI_MODEL` (default `claude-opus-5` conform actuele API-richtlijn; kosten per aanroep gelogd zodat Mark bewust kan af- of opschalen — prijstabel in code voor opus-5/sonnet-5/haiku-4.5).
- **B3.3** Promptopbouw per spec §6: relevante woordenboek-items (full-text match op brontekst) + max 20 recente goedgekeurde vertaalparen als few-shot + brontekst/context. Aantal via env configureerbaar.
- **B3.4** Autorisatie van het endpoint: de client stuurt zijn Supabase-JWT mee; de function verifieert met de service role dat de gebruiker beheerder is van het dialect van de aanvraag én dat `ai_enabled` aan staat. GEBRUIKERSACTIE: `ANTHROPIC_API_KEY` in Vercel zetten en `ai_enabled` aanzetten voor Kessels (kan ik doen op verzoek).
- **B3.5** Zonder API-key is de flow wel end-to-end testbaar: de knop verschijnt (bij ai_enabled) en toont de serverfout netjes.

## Fase 4 — dialect-onboarding

- **B4.1** Migratie 0003: `dialect_requests` (aanvraag nieuw dialect: naam, regio, motivatie, aanvrager; insert door ingelogde gebruiker, eigen aanvragen zichtbaar, beheer door platform-admin).
- **B4.2** Goedkeuren gebeurt client-side door de platform-admin onder RLS (insert `dialects` + `dialect_admins` + update aanvraag): geen serverless function nodig; de bestaande policies staan precies dit toe.
- **B4.3** Kolomrechten-uitzondering: platform-admins moeten `slug`/`ai_enabled` kunnen zetten bij aanmaken — INSERT valt niet onder de UPDATE-kolomrestrictie uit fase 1, dus dit werkt zonder wijziging. `ai_enabled` later aanpassen blijft via service role/SQL (bewust, zie eindreview fase 1).
- **B4.4** Platform-beheerscherm op `/platform` (alleen platform-admins): wachtrij dialect-aanvragen + overzicht dialecten.

## Fase 5 — native (voorbereiding)

- **B5.1** Server heeft geen Java/Android SDK en geen macOS → native builds kunnen hier niet. Fase 5 wordt: Capacitor-dependencies + config + npm-scripts + `docs/native-app.md` (stappenplan gebaseerd op de LMO-lessen incl. app-store-submission). GEBRUIKERSACTIE: builds draaien op eigen machine (Android) / Mac (iOS) en store-accounts.
- **B5.2** Supabase-client krijgt de native-detectie (PKCE-flow, detectSessionInUrl uit) zoals LMO, compile-safe zonder Capacitor geïnstalleerd op web.

## Overig

- **B6.1** UI blijft functioneel-sober; de door Mark gewenste aparte design-stap ("claude design") staat nog open en is niet in deze sprint gedaan (bewust: functionaliteit eerst, restyling raakt dan alle schermen in één keer).
- **B6.2** Versie-bumps per fase: 0.2.0 (fase 2), 0.3.0 (fase 3), 0.4.0 (fase 4), 0.5.0 (fase 5-prep).

## Aanvullingen tijdens de sprint

- **B2.10** (uit eindreview fase 2) Notificatie-endpoint vereist een Supabase-JWT: `nieuwe_aanvraag` alleen door de aanvrager zelf, `aanvraag_vertaald`/`aanvraag_afgewezen` alleen door dialect-/platform-admins. Motivering: anonieme replay/spam-vector (publieke historie lekt aanvraag-ids) gedicht zonder rate-limiting-infrastructuur.

- **B3.6** AI-draft endpoint handelt `stop_reason: "refusal"` expliciet af (nieuw gedrag Claude 5-modellen) en gebruikt geen temperature (verwijderd op Opus 5). Thinking blijft op standaard (adaptief).
- **B3.7** `ai_enabled` gaat alleen op het TEST-project aan; prod blijft uit tot `ANTHROPIC_API_KEY` in Vercel staat (anders ziet Ellen een knop die altijd een foutmelding geeft). GEBRUIKERSACTIE: key zetten, dan zet ik prod aan.
- **B3.8** (uit eindreview fase 3) Als het vertaalveld door de AI-knop is gevuld, gaat het "leermateriaal"-vinkje automatisch uit (beheerder kan bewust weer aanzetten). Motivering: voorkomt AI-op-AI-feedbackloop in het few-shot-corpus.
- **B4.5** Geen e-mailnotificatie "dialect goedgekeurd" in deze sprint (vergt nieuw notificatietype); aanvrager ziet de status in-app bij zijn aanvragen. Vervolgpunt.
- **B5.3** Bundle-id placeholder `nl.vroompies.plat` (naar Ko-fi-naam vroompies; Plat! heeft nog geen eigen domein). LET OP: vóór de eerste store-submission nog wijzigbaar, daarna definitief — expliciet ter beslissing aan Mark voorgelegd in de eindpresentatie.

## Vervolgsessie 2026-08-04 (middag) — backlog-punten

Mark vroeg zelfstandig door te gaan waar de (afgeronde) design-sprint stopte; opgepakt: de vier backlog-punten die geen gebruikersactie vergen. Versie 0.7.0.

- **B8.1** E-mail "dialect goedgekeurd" (B4.5): nieuw type `dialect_goedgekeurd` in `api/notificatie.js`, te triggeren door platform-admins (die keuren goed), mail naar de aanvrager met beheer-link; status moet `approved` zijn. Meteen testinfra voor de hele handler toegevoegd (mock supabase + Resend) — dekte ook het losse backlog-punt.
- **B8.2** `window.prompt` voor afwijsredenen vervangen door gedeelde `AfwijsModal` (wachtrij, inzendingen, platform). Lege reden blijft toegestaan (zelfde semantiek als de oude prompt → "geen reden opgegeven" in de mail).
- **B8.3** Verse-beheerder-bug: beheerrechten worden nu stil ververst bij venster-focus/visibilitychange, gethrottled op 1×/minuut, zonder rechtenLaden-flikkering. Motivering: eenvoudigste oplossing zonder realtime-subscription.
- **B8.4** Compensatie-delete-fout in `keurDialectAanvraagGoed` (adminError-pad) wordt nu gerapporteerd met dialect-id, zelfde patroon als de dubbele-compensatiepaden.

## Design-sprint 2026-08-04

- **B7.1** (Mark akkoord) Twee additieve queries toegestaan voor het design: letterfilter-prefixquery + woordenaantal-count op home. Bestaande queries onaangeraakt.
- **B7.2** (Mark akkoord) Design-elementen zonder datamodel weggelaten (IPA, tags, woord-v/d-dag, beantwoord-door, zekerheid-%, concept-opslaan, woordenboek-toggle); audio-knop wél als "binnenkort"-placeholder; AI-kader toont model+kosten.
