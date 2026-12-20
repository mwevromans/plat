# Sessie-status — bijgewerkt 2026-12-20

> Startpunt voor een volgende sessie: lees dit, dan `docs/backlog.md`.

## Waar we staan

- **v0.7.0 staat live op productie** (https://plat-navy.vercel.app), working tree schoon, alles gepusht naar `main`.
- Testsuite: **127 tests, allemaal groen** (`npx vitest run`); lint schoon.
- De design-sprint (v0.6.0, plan: `docs/superpowers/plans/2026-08-04-design-sprint.md`) is volledig af, gereviewd en gedeployed.
- Vervolgsessie 2026-08-04 (v0.7.0) heeft de vier zelfstandig uitvoerbare backlog-punten afgerond — beslissingen B8.1–B8.4 in `docs/superpowers/decisions/2026-08-03-nachtsprint-beslissingen.md`:
  1. E-mail "dialect goedgekeurd" (`dialect_goedgekeurd` in `api/notificatie.js`) + testinfra voor de hele handler. **Let op:** mailt pas echt zodra `RESEND_API_KEY` in Vercel staat; tot die tijd nette skip met server-log.
  2. `AfwijsModal` vervangt `window.prompt` (wachtrij, inzendingen, platform).
  3. Beheerrechten verversen stil bij venster-focus (max 1×/min) — verse beheerder ziet de Beheer-tab zonder herladen.
  4. Compensatie-delete-fout in `keurDialectAanvraagGoed` wordt gerapporteerd met dialect-id.

## Onderhoud 2026-12-19/20 (geen functionele wijzigingen, versie blijft 0.7.0)

- **Beveiligingsupdates live** (PR #1 en #2): vite, react-router, Capacitor 8.7.1 (ook in de iOS `Package.swift`), zod, vitest 4 en `@capacitor/assets` 4. `npm audit --omit=dev` is schoon.
- **`css-what` opgelost:** een override in `package.json` geeft `@capacitor/assets` een nieuwere `node-html-parser`. `npm audit` is volledig schoon. De override kan weg zodra `@capacitor/assets` dit zelf oplost.
- **Capacitor 9** is uit, bewust nog niet gedaan: pas overstappen als er weer aan de app gewerkt wordt, want dat vraagt een testbuild op Android en iOS.
- **CI** (PR #3): `.github/workflows/ci.yml` draait lint en tests bij elke PR en push naar `main`. De check is bewust niet verplicht gesteld.
- **Dependabot:** meldingen en automatische beveiligings-PR's staan aan. Na een Capacitor-update: `npx cap sync` draaien en `Package.swift` meecommitten.
- **Nog te doen:** inloggen en een vertaling aanvragen in de browser natesten; de Capacitor-patch bereikt de apps pas met een nieuwe native build (Android/iOS-build met 8.7.1 nog niet getest).

## Eerstvolgende acties

**Mark (blokkeert vervolgstappen):** zie "Acties Mark" in `docs/backlog.md` — Vercel env-vars (daarna zet Claude `ai_enabled` aan op prod), Ellen laten inloggen (daarna maakt Claude haar beheerder van Kessels), woordenboek vullen, bundle-id bevestigen (B5.3).

**Claude (grotere klussen, elk eerst een plan):** push-notificaties, native builds + store-submission (`docs/native-app.md`), AI-concept zichtbaar voor aanvragers (spec-fase), datamodel-uitbreidingen uit design (B7.2). Kleine restpunten staan onder "Kleine punten" in de backlog.

## Werkwijze (samenvatting)

Plan per klus → TDD, taak = commit → suite groen → push naar `main` (auto-deploy Vercel) → smoke-test: poll tot de nieuwe versiestring in de productie-JS-bundle staat. Zelfstandige beslissingen loggen met B-nummers in het beslissingenlog; versiebump via `npm version X --no-git-tag-version` + `node scripts/sync-native-versie.mjs`.
