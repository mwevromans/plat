# Plat! — Backlog

Bijgewerkt: 2026-08-04. Volgorde = grofweg prioriteit.

## Acties Mark (configuratie)
- [ ] Vercel env-vars zetten + redeploy: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ANTHROPIC_API_KEY` (daarna: Claude zet `ai_enabled` aan op prod)
- [ ] Ellen één keer laten inloggen → Claude maakt haar dialect-beheerder van Kessels
- [ ] Woordenboek vullen (via beheerscherm of lijstje aan Claude)
- [ ] Bundle-id bevestigen vóór eerste store-submission (nu placeholder `nl.vroompies.plat`, B5.3)

## Functioneel vervolgwerk
- [ ] Push-notificaties (FCM/APNs; last-man-out-opzet herbruikbaar)
- [ ] E-mail "dialect goedgekeurd" (nieuw notificatietype, B4.5)
- [ ] Native builds + store-submission (stappenplan: docs/native-app.md)
- [ ] AI-concept zichtbaar voor aanvragers ("concept, nog niet gecontroleerd") — spec-fase na testmodus
- [ ] Datamodel-uitbreidingen uit design: IPA, audio, tags, "Woord van de dag", "beantwoord door", concept-opslaan in beheer (weggelaten in design-sprint, B7.2)

## Kleine punten (uit reviews, bewust uitgesteld)
- [ ] Magic-link smoke-test op web na fase-5 trailing-slash-wijziging
- [ ] `rejection_reason` bij dialect_requests-insert vullbaar (cosmetisch; toekomstige migratie)
- [ ] window.prompt voor afwijsredenen vervangen door nette modal (kan in design-vervolg)
- [ ] Fouten van compensatie-deletes in platform.js rapporteren
- [ ] api/notificatie.js eigen testinfra
- [ ] Sonnet-5-introprijs niet in AI-prijstabel (indicatief)
- [ ] Beheer-tab verschijnt pas na herladen voor verse beheerder
