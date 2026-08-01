# Plat!

Woordenboek en vertaalapp voor dialecten — te beginnen met het Kessels.
Iedereen kan woorden opzoeken; ingelogde gebruikers kunnen straks zinnen
laten vertalen door de beheerder van het dialect.

Spec: `docs/superpowers/specs/2026-08-01-plat-dialect-app-design.md`

## Tech stack

React 19 + Vite + Tailwind v4 · Supabase (Postgres, RLS, magic-link auth) ·
Vercel · Capacitor (iOS/Android, fase 5)

## Lokaal ontwikkelen

1. `npm install`
2. Maak `.env.local` op basis van `.env.example` (wijs naar het **test**-project)
3. `npm run dev`

Database-migraties: zie `supabase/README.md`.

## Scripts

- `npm test` — Vitest
- `npm run lint` — ESLint
- `npm run build` — productie-build
- `node scripts/migreer-kessels.mjs` — eenmalige datamigratie (zie env-vars in het script)
