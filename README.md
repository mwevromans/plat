# Plat!

Woordenboek en vertaalapp voor dialecten — te beginnen met het Kessels.

## Functies

- **Woordenboek**: Dialectwoorden opzoeken (iedereen)
- **Vertalingen aanvragen**: Zinnen indienen voor vertaling; beheerder vertaalt via beheerscherm met vertalingswachtrij
- **Mijn aanvragen**: Ingelogde gebruikers zien status van hun verzoeken en klare vertalingen
- **Publieke vertalingsgeschiedenis**: Voltooide vertalingen zijn zichtbaar voor iedereen
- **Woorden insturen**: Gebruikers sturen woorden in; beheerder keurt goed en voegt toe aan woordenboek
- **Beheerscherm**: Beheerders beheren vertalingswachtrij, keuren woorden goed, configureren dialect
- **E-mailnotificaties**: Meldingen via Resend (env: `RESEND_API_KEY`)
- **AI-testmodus**: Beheerders kunnen AI-conceptvertalingen genereren (Claude of OpenAI-compatible); kosten per aanroep gelogd; per dialect aan/uit via `dialects.ai_enabled`; concept alleen voor beheerders zichtbaar
- **Dialect aanvragen**: Ingelogde gebruikers vragen een nieuw dialect aan (naam, regio, motivatie) en zien de status ervan bij hun aanvragen
- **Platform-beheerscherm**: Platformbeheerders keuren dialect-aanvragen goed of af; bij goedkeuring wordt het dialect aangemaakt en de aanvrager automatisch beheerder; overzicht van alle dialecten (incl. status en AI-instelling)

Spec: `docs/superpowers/specs/2026-08-01-plat-dialect-app-design.md`

## Design

Visuele identiteit (Kessels-editie: Petrona voor dialect, Instrument Sans voor
interface, de Maaslijn als signatuur-motief) is geïmplementeerd volgens de
handoff in `docs/design_handoff_plat/README.md` (design tokens, componenten,
acceptatiecriteria).

## Tech stack

React 19 + Vite + Tailwind v4 · Supabase (Postgres, RLS, magic-link auth) ·
Vercel (email via Resend) · Capacitor (iOS/Android, fase 5)

## Lokaal ontwikkelen

1. `npm install`
2. Maak `.env.local` op basis van `.env.example` (wijs naar het **test**-project)
3. `npm run dev`

Database-migraties: zie `supabase/README.md`.

## Native app (iOS/Android)

Capacitor-schil om dezelfde webbuild, met deep-link magic-link-login. Setup,
dagelijkse workflow en store-voorbereiding: zie `docs/native-app.md`.

## Vercel omgevingsvariabelen

**E-mailnotificaties (fase 2+):**
- `RESEND_API_KEY` — API-sleutel voor Resend
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` — Service role key voor server-side API-calls
- `MAIL_VAN` (optioneel) — e-mailafzender (standaard: `Plat! <onboarding@resend.dev>`)
- `SITE_URL` (optioneel) — basis-URL voor links in e-mails (standaard: `https://plat-navy.vercel.app`)

**AI-testmodus (fase 3+):**
- `ANTHROPIC_API_KEY` — Activeert Claude als AI-provider; model is `AI_MODEL` (standaard: `claude-opus-5`)
- `AI_ENDPOINT_URL` — OpenAI-compatible endpoint (bijv. lokale Ollama); verplicht met `AI_MODEL` als `ANTHROPIC_API_KEY` niet ingesteld
- `AI_MODEL` — Model-ID voor AI-provider (standaard: `claude-opus-5`; verplicht bij `AI_ENDPOINT_URL`)
- `AI_MAX_VOORBEELDEN` — Maximum aantal voorbeelden voor prompt-context (standaard: 20)

AI per dialect wordt beheerd via de kolom `dialects.ai_enabled` (platformbeheer/SQL). Conceptvertalingen zijn alleen zichtbaar voor dialect- en platformbeheerders.

## Bekende beperkingen

- Geen e-mailnotificatie bij goedkeuren/afwijzen van een dialect-aanvraag (B4.5): vergt een nieuw notificatietype in `api/notificatie.js`, bewust uitgesteld naar een vervolgfase. De aanvrager ziet de status in-app bij "Mijn aanvragen".

## Scripts

- `npm test` — Vitest
- `npm run lint` — ESLint
- `npm run build` — productie-build
- `npm run release:native` — trekt de native storeversies (Android/iOS) gelijk met `package.json`
- `node scripts/migreer-kessels.mjs` — eenmalige datamigratie (zie env-vars in het script)
