# Plat! — dialect-vertaalapp — Design

**Datum:** 2026-08-01
**Status:** goedgekeurd ontwerp, wacht op implementatieplan
**Voorgangers:** [Kessels-repo](https://github.com/mwevromans/Kessels) (SvelteKit-woordenboek, v0.9.0), [last-man-out](https://github.com/mwevromans/last-man-out) (React + Capacitor, bewezen store-route)

## 1. Doel

Een app (web + iOS + Android) waarmee mensen dialectwoorden kunnen opzoeken en Nederlandse zinnen/teksten kunnen laten vertalen naar een dialect. Start met Kessels (Limburgs), waar Ellen de beheerder/vertaler is. De opzet is vanaf dag één multi-tenant zodat elk dialect zijn eigen woordenboek, beheerder en vertaalwachtrij kan krijgen.

Het systeem bouwt al doende een corpus op (woordenboek + goedgekeurde vertaalparen) waarmee AI-vertaling later steeds beter wordt — eerst als hulpmiddel voor de beheerder, mogelijk uiteindelijk als directe vertaler.

## 2. Kernbeslissingen

| Onderwerp | Beslissing |
|---|---|
| Vertaalflow | Wachtrij: beheerder (Ellen) vertaalt handmatig. Architectuur voorbereid op AI; in v1 alleen een AI-testmodus voor de beheerder. |
| Multi-tenant | Vanaf dag 1. Elk dialect is een tenant met eigen woordenboek, beheerders en aanvragen. |
| Nieuw dialect | Op aanvraag via de app; platform-admin (Mark) keurt goed. |
| Accounts | Magic link via Supabase (geen wachtwoorden). |
| Historie | Goedgekeurde vertalingen publiek doorzoekbaar per dialect; aanvrager kan per aanvraag kiezen "niet publiek delen". |
| Notificaties | E-mail in v1 (Resend); push (FCM/APNs) in fase 2 op basis van de LMO-opzet. |
| Stack | Nieuw project: React 19 + Vite + Tailwind v4 + Supabase + Capacitor 8 + Vercel — zelfde stack als last-man-out. Kessels-codebase wordt losgelaten. |
| Database | Nieuw Supabase-project (+ apart testproject). Bestaande Kessels-data (woorden + inzendingen) wordt eenmalig gemigreerd. |
| Scope v1 | Kern (woordenboek, vertaalwachtrij, publieke historie, moderatie) + AI-testmodus + native apps in de stores. Geen Ko-fi/monetisatie, geen woord-van-de-dag. |
| Naam | **Plat!** ("plat kalle" = dialect spreken; werkt voor elk dialect). Domein/store-naam checken bij projectopzet. |
| UI-design | Buiten deze spec; wordt een aparte design-stap (design-skill/consultation) op basis van dit functionele ontwerp. |

## 3. Architectuur

- **Frontend:** React 19 + Vite + Tailwind CSS v4, mobile-first SPA.
- **Backend:** Supabase — Postgres met RLS, magic-link auth. Nieuw project voor productie, apart project voor test (zoals bij LMO).
- **Serverless:** Vercel `api/`-functies voor e-mail (Resend) en het AI-concept-endpoint.
- **Native:** Capacitor 8 (iOS + Android): dezelfde webbuild in een native schil. Versiesync-script (`release:native`), release-checklist en store-docs uit last-man-out worden overgenomen.
- **Hosting web:** Vercel.

De AI-vertaling zit achter één interface (`api/ai-draft`): de frontend vraagt alleen "een concept voor deze aanvraag". Welke provider erachter zit is server-side configuratie. Elke aanroep logt provider, model, tokens en kosten.

## 4. Datamodel (multi-tenant)

Alles hangt onder een `dialect_id`.

| Tabel | Doel |
|---|---|
| `dialects` | Naam, slug, regio, status (`pending` / `active` / `archived`), `ai_enabled`-vlag. |
| `dialect_admins` | Wie beheert welk dialect; rol `beheerder` of `moderator`. |
| `dialect_requests` | Aanvragen voor een nieuw dialect (naam, motivatie, aanvrager, status); goedkeuring door platform-admin. |
| `words` | Woordenboek per dialect: dialectwoord, NL-betekenis, voorbeeldzin, etymologie, woordsoort, status, full-text zoekindex (`simple` config, zoals in Kessels). Uniek per dialect. |
| `word_submissions` | Ingestuurde woorden, wachtend op moderatie. |
| `translation_requests` | Vertaalwachtrij: NL-brontekst, contextnotitie, status (`pending` / `translated` / `rejected`), definitieve vertaling, vertaald door/op, `is_public` (keuze aanvrager, standaard aan), `training_eligible` (standaard aan bij goedkeuren, bewust gezet), admin-only `ai_draft` + `ai_draft_meta`. |
| `ai_calls` | Log per AI-aanroep: dialect, request, provider, model, tokens in/uit, kosten, duur. |
| `platform_admins` | Platformbeheer en dialect-goedkeuring. |
| `training_exports` | Exportlog voor toekomstige fine-tuning (zoals in Kessels al voorzien). |

**RLS** volgens het Kessels/LMO-patroon:

- Woordenboek (`words`, status active) en publieke historie (`translation_requests` met status `translated` én `is_public`): leesbaar voor iedereen.
- Eigen aanvragen: zichtbaar voor de aanvrager.
- Alles binnen een dialect: voor de beheerders van dat dialect.
- `ai_draft`, `ai_calls`, moderatie: alleen beheerders. Admin-checks via `SECURITY DEFINER`-functies (les uit Kessels: RLS-recursie vermijden).

**Datamigratie:** eenmalig script dat `kessels.words` en relevante `kessels.submissions` uit het oude Supabase-project naar het nieuwe schema overzet onder het dialect "Kessels".

## 5. Vertaalflow

**Aanvrager:** inloggen → dialect kiezen → NL-tekst + optionele context ("voor een verjaardagskaart") + vinkje "mag in de publieke historie" (standaard aan) → aanvraag zichtbaar in "Mijn aanvragen" met status.

**Beheerder (Ellen):** e-mail bij nieuwe aanvraag → wachtrij in beheerscherm → vertaling typen, of eerst **"AI-concept"** klikken (alleen zichtbaar/beschikbaar als `ai_enabled` aan staat; concept alleen voor beheerder, vult het vertaalveld als startpunt) → goedkeuren: status `translated`, aanvrager krijgt e-mail, vertaling verschijnt (indien publiek) in de historie. Afwijzen kan met reden.

**Woorden insturen:** zoals in Kessels — gebruikers sturen woorden in, beheerder modereert en zet ze (eventueel gecorrigeerd) in het woordenboek.

## 6. AI-voorbereiding

**V1 (testmodus):** het `api/ai-draft`-endpoint bouwt een prompt met:

1. relevante woordenboek-items (full-text match op de brontekst),
2. de meest recente goedgekeurde vertaalparen van dat dialect als few-shot voorbeelden (start: maximaal 20, configureerbaar),
3. de brontekst + context.

Geen fine-tuning in v1 — het "leren" is dat elke goedgekeurde vertaling het voorbeeldcorpus laat groeien.

**Provider-interface** met twee voorziene implementaties:

- **Claude API** (nu, voor testen van kwaliteit en kosten);
- **OpenAI-compatible HTTP-endpoint** (later, voor een lokale LLM via bijv. Ollama — zelfde protocol).

Provider/model per omgeving configureerbaar; `ai_enabled` per dialect. Kosten per aanroep gelogd in `ai_calls` zodat er vanaf dag één inzicht is in wat AI zou kosten.

**Later (voorbereid, buiten v1):** AI-concept direct aan de aanvrager tonen als "concept, nog niet gecontroleerd door de beheerder"; fine-tuning op het corpus via `training_exports`.

## 7. Auth, rollen & notificaties

- Magic link via Supabase; één account werkt voor alle dialecten.
- Rollen: gebruiker → dialect-beheerder/moderator (per dialect) → platform-admin.
- E-mail v1 via Resend vanuit Vercel-functies: "nieuwe aanvraag" (beheerder), "je vertaling is klaar" (aanvrager), "dialect goedgekeurd" (nieuwe beheerder).
- Push-notificaties: fase 2, hergebruik van de LMO FCM/APNs-opzet.

## 8. Native & stores

Capacitor 8 zoals bij LMO: web-first bouwen, native schil eromheen. Overnemen uit last-man-out: `docs/native-app.md`, `docs/app-store-submission.md`, release-checklist, versiesync-script, store-assets-aanpak.

Aandachtspunt (LMO-ervaring): Apple is streng op "web wrapper"-apps — zorg voor zichtbare native waarde (nette navigatie, straks push) en schrijf de store-teksten daarop.

## 9. Fasering & verificatie

1. **Fundament:** repo, Supabase-schema + RLS, magic link, dialect Kessels + datamigratie → *verifieer: Kessels-woordenboek doorzoekbaar op web.*
2. **Vertaalwachtrij:** aanvraag → e-mail → beheerscherm → goedkeuren → publieke historie → *verifieer: end-to-end met echt e-mailadres.*
3. **AI-testmodus:** provider-interface + Claude-implementatie + kostenlog → *verifieer: concept alleen zichtbaar voor beheerder; kosten gelogd.*
4. **Dialect-onboarding:** aanvraagflow + goedkeuring door platform-admin → *verifieer: tweede testdialect aanmaken.*
5. **Native + stores:** Capacitor-schil, store-assets, submission → *verifieer: TestFlight/interne test op echte toestellen.*

UI-design wordt vóór/tijdens fase 1–2 gedaan als aparte design-stap.

**Testen:** Vitest voor logica (zoals LMO) + handmatige QA-checklist per release. RLS-gedrag wordt geverifieerd met testgebruikers in het testproject.

## 10. Buiten scope v1

- Monetisatie (Ko-fi, RevenueCat, AdMob)
- Woord-van-de-dag / spelelementen
- Push-notificaties (fase 2)
- AI-concept zichtbaar voor aanvragers; fine-tuning / lokale LLM in productie
- Meertalige UI (app is Nederlandstalig)
