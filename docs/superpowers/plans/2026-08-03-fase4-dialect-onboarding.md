# Plat! Fase 4 — Dialect-onboarding — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development.

**Goal:** Ingelogde gebruikers kunnen een nieuw dialect aanvragen; de platform-admin keurt goed (dialect + beheerderschap ontstaan automatisch) of wijst af; platform-beheerscherm op `/platform`.

**Architecture:** Migratie 0003 (`dialect_requests`). Goedkeuren gebeurt client-side door de platform-admin onder RLS (B4.2): insert `dialects` (policy `dialects_platform_insert`), insert `dialect_admins` (policy `dialect_admins_platform_all`), update aanvraag. Geen serverless function. Beslissingen B4.x.

## Global Constraints

- Nederlands identifiers/UI; Engelse DB-kolommen; JS + korte NL JSDoc; Conventional Commits NL; bestaande patronen (actief-guards, dunne lib-laag, guard-componenten zoals BeheerGuard).
- RLS-eisen migratie: insert door authenticated met `requester_id = auth.uid() AND status = 'pending'`; SELECT eigen aanvragen of platform-admin; UPDATE alleen platform-admin. CHECK op status (`pending`/`approved`/`rejected`).
- Dialectnaam/slug: slug via bestaande `slugify`; uniekheidsfout netjes tonen (dialects.slug UNIQUE).
- Versie 0.4.0 in laatste taak.

---

### Task 1: Migratie 0003 — dialect_requests

**Files:** Create: `supabase/migrations/0003_dialect_requests.sql`.

**SQL (verbatim):**
```sql
-- =============================================================
-- Plat! — migratie 0003 (fase 4: dialect-onboarding)
-- Aanvragen voor een nieuw dialect; goedkeuring door platform-admin (B4.1/B4.2).
-- =============================================================

CREATE TABLE dialect_requests (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id     uuid NOT NULL REFERENCES auth.users,
    name             text NOT NULL,
    region           text,
    motivation       text NOT NULL,
    status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason text,
    dialect_id       uuid REFERENCES dialects ON DELETE SET NULL,  -- gezet bij goedkeuring
    created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX dialect_requests_status_idx ON dialect_requests (status);

ALTER TABLE dialect_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY dialect_requests_insert ON dialect_requests
    FOR INSERT TO authenticated
    WITH CHECK (requester_id = auth.uid() AND status = 'pending' AND dialect_id IS NULL);
CREATE POLICY dialect_requests_read ON dialect_requests
    FOR SELECT USING (requester_id = auth.uid() OR is_platform_admin());
CREATE POLICY dialect_requests_platform_update ON dialect_requests
    FOR UPDATE USING (is_platform_admin());
```

**Steps:** bestand → sanity-read → commit `feat: migratie 0003 — dialect_requests`. Controller draait op test+prod.

---

### Task 2: Aanvraagflow voor gebruikers

**Files:** Create: `src/lib/dialectAanvragen.js`, `src/pages/DialectAanvragen.jsx`. Modify: `src/App.jsx` (route `/dialect-aanvragen`), `src/pages/Home.jsx` (link onder de dialectlijst: "Staat jouw dialect er niet bij? Vraag het aan →").

**Interfaces:**
- `maakDialectAanvraag({ requesterId, name, region, motivation })` → insert alleen die kolommen, `.select().single()`
- `getMijnDialectAanvragen(userId)` → eigen aanvragen, order created_at desc

**DialectAanvragen.jsx:** ingelogd vereist (patroon Vertalen.jsx incl. laden-guard). Formulier: naam dialect (verplicht), regio (optioneel), motivatie (verplicht, textarea, placeholder over beheerder worden). Whitespace-guard + trim. Na succes: bevestiging ("We nemen contact op zodra je aanvraag beoordeeld is") + lijstje eigen aanvragen met status (hergebruik statusLabel/statusKleur — mapping approved→'Goedgekeurd' vergt uitbreiding van STATUS_LABELS met `approved: 'Goedgekeurd'`; voeg toe met test).

**Steps:** TDD status-uitbreiding → lib + pagina + route + home-link → suite/lint/build → commit `feat: dialect-aanvraagflow voor gebruikers`.

---

### Task 3: Platform-beheerscherm + goedkeuren + versie 0.4.0

**Files:** Create: `src/components/PlatformGuard.jsx` (+ test, patroon BeheerGuard maar op isPlatformAdmin), `src/pages/Platform.jsx`, `src/lib/platform.js`. Modify: `src/App.jsx` (route `/platform`), `src/components/Layout.jsx` (link "Platform" in header, alleen als isPlatformAdmin), `package.json` (0.4.0), `README.md` (functies fase 4).

**`src/lib/platform.js`:**
- `getDialectAanvragen()` → pending aanvragen, order created_at asc
- `getAlleDialecten()` → alle dialecten (ook pending/archived), order name
- `keurDialectAanvraagGoed(aanvraag)` → (1) insert `dialects` `{ slug: slugify(aanvraag.name), name: aanvraag.name, region: aanvraag.region, status: 'active' }` `.select().single()`; bij unieke-slug-fout `{ error }` met leesbare melding; (2) insert `dialect_admins` `{ dialect_id, user_id: aanvraag.requester_id, role: 'beheerder' }`; bij fout: compenserende delete van het dialect (patroon keurInzendingGoed uit beheer.js) en `{ error }`; (3) update aanvraag `{ status: 'approved', dialect_id }` eq id eq status 'pending' met `.select()`; 0 rijen → compenserende deletes (dialect_admins + dialect) + `{ error: 'aanvraag is al afgehandeld' }`. Unit-tests met gemockte supabase-client (patroon beheer.test.js): succes-volgorde, slugbotsing, tweede-stap-falen → compensatie, derde-stap-0-rijen → dubbele compensatie.
- `wijsDialectAanvraagAf(id, reden)` → update status 'rejected' + rejection_reason, eq status 'pending', `.select()`, 0 rijen → `{ error }`

**Platform.jsx:** PlatformGuard eromheen. Sectie "Dialect-aanvragen" (pending: naam, regio, motivatie, datum; knoppen Goedkeuren / Afwijzen-met-reden via prompt zoals elders) en sectie "Dialecten" (naam, slug, status, ai_enabled als tekst). Na mutatie herladen; fouten tonen per bestaand patroon. Vermeld bij goedkeuren in een infotekst dat de aanvrager automatisch beheerder wordt.

**Notificatie (bewust NIET):** e-mail "dialect goedgekeurd" vergt uitbreiding van api/notificatie.js met een nieuw type; dat kan in een vervolgfase — de aanvrager ziet de status bij zijn aanvragen. Noteer als bewuste beperking in README (B4.x-addendum door controller).

**Steps:** TDD PlatformGuard + platform.js → pagina + routes + header → versie/README → suite/lint/build → commit `feat: platform-beheerscherm met dialect-goedkeuring` + commit `chore: versie 0.4.0 + README fase 4` (mag ook één commit zijn; kies zelf, meld het).

---

## Acceptatie fase 4 (spec)

Tweede testdialect aanmaken via de flow: gebruiker vraagt aan → platform-admin keurt goed op /platform → dialect zichtbaar op home, aanvrager is beheerder (ziet Beheer-tab). Controller verifieert dit end-to-end op het testproject na de merge.
