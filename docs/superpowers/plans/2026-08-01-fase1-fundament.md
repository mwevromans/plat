# Plat! Fase 1 — Fundament — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Werkende web-app met magic-link login en een publiek doorzoekbaar Kessels-woordenboek, gevoed door de gemigreerde data uit de oude Kessels-app.

**Architecture:** React 19 SPA (Vite + Tailwind v4) op Vercel, tegen een nieuw Supabase-project (Postgres + RLS + magic-link auth). Multi-tenant vanaf dag 1: alle data hangt onder `dialect_id`, publieke routes zijn gescoped op dialect-slug (`/kessels/woordenboek`). Patronen en conventies volgen last-man-out (JS + JSDoc, Nederlandse identifiers/UI, databaselaag in `src/lib/`, contexts in `src/context/`).

**Tech Stack:** React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), react-router-dom v7, @supabase/supabase-js v2, Vitest, ESLint flat config, Vercel.

**Spec:** `docs/superpowers/specs/2026-08-01-plat-dialect-app-design.md`

## Global Constraints

- Taal: UI-teksten en identifiers in het **Nederlands**; databasetabellen/-kolommen in het **Engels** (exact zoals spec §4: `dialects`, `dialect_admins`, `platform_admins`, `words`, `word_submissions`, `translation_requests`).
- JavaScript (`.jsx`/`.js`/`.mjs`) met JSDoc — **geen** TypeScript (conventie last-man-out).
- Full-text search met Postgres `simple` config (Nederlandse stemmer werkt slecht voor dialect — les uit Kessels).
- RLS-admin-checks via `SECURITY DEFINER`-functies (nooit subqueries op de rollentabel zelf in policies — RLS-recursie, les uit Kessels).
- Alle commits: Conventional Commits, Nederlandstalige omschrijving.
- Versienummer in `package.json` is de bron van waarheid; start op `0.1.0`.
- Geen features buiten fase 1: géén insturen-UI, géén vertaalwachtrij-UI, géén AI, géén e-mail, géén Capacitor (latere fasen).

## Prerequisites (gebruiker, vóór Taak 2 resp. Taak 7)

1. Twee Supabase-projecten aanmaken op supabase.com: **plat-test** en **plat-prod** (regio West-EU). Voor lokaal ontwikkelen wijst `.env.local` naar **plat-test**.
2. Voor Taak 7 (datamigratie): de service-role key van het **oude** Kessels-project en van **plat-test**/**plat-prod** klaarleggen.
3. Voor Taak 8: Vercel-account gekoppeld aan GitHub-repo `mwevromans/plat`.

---

### Task 1: Projectscaffold

**Files:**
- Create: `package.json`, `vite.config.js`, `eslint.config.js`, `index.html`, `.env.example`, `.gitignore`
- Create: `src/main.jsx`, `src/App.jsx`, `src/index.css`
- Test: `src/App.test.jsx` (smoke: Vitest werkt)

**Interfaces:**
- Produces: draaiende dev-server, `npm test`, `npm run lint`, `npm run build`; globale define `__APP_VERSION__`.

- [ ] **Step 1: Schrijf `package.json`**

```json
{
  "name": "plat",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint .",
    "test": "vitest run",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.106.1",
    "react": "^19.2.6",
    "react-dom": "^19.2.6",
    "react-router-dom": "^7.15.1"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@tailwindcss/vite": "^4.3.0",
    "@vitejs/plugin-react": "^6.0.1",
    "eslint": "^10.3.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.2",
    "globals": "^17.6.0",
    "jsdom": "^26.0.0",
    "tailwindcss": "^4.3.0",
    "vite": "^7.0.0",
    "vitest": "^3.0.0",
    "@testing-library/react": "^16.1.0"
  }
}
```

- [ ] **Step 2: Schrijf `vite.config.js`** (versie-define zoals LMO)

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'fs'

const { version } = JSON.parse(readFileSync('./package.json', 'utf-8'))

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: false,
  },
})
```

- [ ] **Step 3: Schrijf `eslint.config.js`**

```js
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', '.claude']),
  {
    files: ['**/*.{js,jsx,mjs}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node, __APP_VERSION__: 'readonly' },
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
  },
])
```

- [ ] **Step 4: Schrijf `index.html`, `src/index.css`, `src/main.jsx`, `src/App.jsx`, `.env.example`, `.gitignore`**

`index.html`:
```html
<!doctype html>
<html lang="nl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Plat!</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

`src/index.css`:
```css
@import 'tailwindcss';
```

`src/main.jsx`:
```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)
```

`src/App.jsx` (placeholder; routes komen in Taak 6):
```jsx
export default function App() {
  return <h1 className="p-4 text-2xl font-bold">Plat!</h1>
}
```

`.env.example`:
```env
VITE_SUPABASE_URL=https://jouw-project.supabase.co
VITE_SUPABASE_ANON_KEY=jouw-anon-key
```

`.gitignore`:
```
node_modules/
dist/
.env
.env.local
.vercel
```

- [ ] **Step 5: Schrijf de smoke-test `src/App.test.jsx`**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('rendert de app-naam', () => {
    render(<App />)
    expect(screen.getByText('Plat!')).toBeTruthy()
  })
})
```

- [ ] **Step 6: Installeer en verifieer**

Run: `npm install && npm test && npm run lint && npm run build`
Expected: test PASS (1 passed), lint zonder fouten, build maakt `dist/`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: projectscaffold (Vite + React 19 + Tailwind v4 + Vitest)"
```

---

### Task 2: Databaseschema + RLS (migratie 0001)

**Files:**
- Create: `supabase/migrations/0001_init.sql`
- Create: `supabase/README.md` (hoe uitvoeren)

**Interfaces:**
- Produces: tabellen `dialects`, `dialect_admins`, `platform_admins`, `words`, `word_submissions`, `translation_requests`; helpers `is_platform_admin()`, `is_dialect_admin(uuid)`; seed-dialect `kessels`. Latere fasen voegen `dialect_requests`, `ai_drafts`, `ai_calls`, `training_exports` toe in eigen migraties.

- [ ] **Step 1: Schrijf `supabase/migrations/0001_init.sql`**

```sql
-- =============================================================
-- Plat! — initiële migratie (fase 1)
-- Uitvoeren: Supabase dashboard → SQL Editor → Run
-- Eerst op plat-test, daarna (na verificatie) op plat-prod.
-- =============================================================

-- ── Tabellen ────────────────────────────────────────────────
CREATE TABLE dialects (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        text NOT NULL UNIQUE,
    name        text NOT NULL,
    region      text,
    status      text NOT NULL DEFAULT 'pending',  -- 'pending' | 'active' | 'archived'
    ai_enabled  boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE platform_admins (
    user_id   uuid PRIMARY KEY REFERENCES auth.users,
    added_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE dialect_admins (
    dialect_id  uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    user_id     uuid NOT NULL REFERENCES auth.users,
    role        text NOT NULL DEFAULT 'beheerder',  -- 'beheerder' | 'moderator'
    added_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (dialect_id, user_id)
);

CREATE TABLE words (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dialect_id       uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    slug             text NOT NULL,
    dialect_word     text NOT NULL,
    dutch_meaning    text NOT NULL,
    example_sentence text,
    etymology        text,
    part_of_speech   text,
    status           text NOT NULL DEFAULT 'active',  -- 'active' | 'deprecated'
    search_vector    tsvector,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now(),
    UNIQUE (dialect_id, slug),
    UNIQUE (dialect_id, dialect_word)
);

CREATE INDEX words_search_idx  ON words USING gin(search_vector);
CREATE INDEX words_dialect_idx ON words (dialect_id, status);

CREATE TABLE word_submissions (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dialect_id       uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    submitted_by     uuid REFERENCES auth.users,      -- NULL bij gemigreerde data
    original_word    text NOT NULL,
    dutch_meaning    text,
    context_note     text,
    status           text NOT NULL DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
    rejection_reason text,
    word_id          uuid REFERENCES words ON DELETE SET NULL,
    created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX word_submissions_dialect_status_idx ON word_submissions (dialect_id, status);

CREATE TABLE translation_requests (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dialect_id        uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    requester_id      uuid REFERENCES auth.users,     -- NULL bij gemigreerde data
    source_text       text NOT NULL,
    context_note      text,
    status            text NOT NULL DEFAULT 'pending', -- 'pending' | 'translated' | 'rejected'
    translated_text   text,
    translated_by     uuid REFERENCES auth.users,
    translated_at     timestamptz,
    rejection_reason  text,
    is_public         boolean NOT NULL DEFAULT true,
    training_eligible boolean NOT NULL DEFAULT false,  -- EXPLICIET door beheerder gezet
    created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX translation_requests_dialect_status_idx ON translation_requests (dialect_id, status);
CREATE INDEX translation_requests_requester_idx      ON translation_requests (requester_id);

-- ── Search-vector trigger ('simple': geen NL-stemmer op dialect) ──
CREATE OR REPLACE FUNCTION update_words_search_vector()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.search_vector := to_tsvector('simple',
        coalesce(NEW.dialect_word, '')  || ' ' ||
        coalesce(NEW.dutch_meaning, '') || ' ' ||
        coalesce(NEW.example_sentence, '')
    );
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER words_search_update
    BEFORE INSERT OR UPDATE ON words
    FOR EACH ROW EXECUTE FUNCTION update_words_search_vector();

-- ── Helpers (SECURITY DEFINER: geen RLS-recursie — les uit Kessels) ──
CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid()) $$;

CREATE OR REPLACE FUNCTION is_dialect_admin(p_dialect_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT EXISTS (
     SELECT 1 FROM dialect_admins
     WHERE user_id = auth.uid() AND dialect_id = p_dialect_id
   ) OR is_platform_admin() $$;

-- ── Row Level Security ──────────────────────────────────────
ALTER TABLE dialects             ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_admins      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dialect_admins       ENABLE ROW LEVEL SECURITY;
ALTER TABLE words                ENABLE ROW LEVEL SECURITY;
ALTER TABLE word_submissions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE translation_requests ENABLE ROW LEVEL SECURITY;

-- dialects: actieve publiek leesbaar; beheer door dialect-admin/platform-admin
CREATE POLICY dialects_public_read ON dialects
    FOR SELECT USING (status = 'active' OR is_dialect_admin(id));
CREATE POLICY dialects_admin_update ON dialects
    FOR UPDATE USING (is_dialect_admin(id));
CREATE POLICY dialects_platform_insert ON dialects
    FOR INSERT WITH CHECK (is_platform_admin());
CREATE POLICY dialects_platform_delete ON dialects
    FOR DELETE USING (is_platform_admin());

-- platform_admins: alleen platform-admins (helper is SECURITY DEFINER → geen recursie)
CREATE POLICY platform_admins_admin_all ON platform_admins
    FOR ALL USING (is_platform_admin());

-- dialect_admins: eigen rijen zichtbaar; beheer door platform-admin
CREATE POLICY dialect_admins_own_read ON dialect_admins
    FOR SELECT USING (user_id = auth.uid() OR is_platform_admin());
CREATE POLICY dialect_admins_platform_all ON dialect_admins
    FOR ALL USING (is_platform_admin());

-- words: actieve publiek leesbaar; dialect-admins alles binnen hun dialect
CREATE POLICY words_public_read ON words
    FOR SELECT USING (status = 'active' OR is_dialect_admin(dialect_id));
CREATE POLICY words_admin_all ON words
    FOR ALL USING (is_dialect_admin(dialect_id));

-- word_submissions: insturen door ingelogde gebruikers; eigen + admin lezen; admin muteren
CREATE POLICY word_submissions_insert ON word_submissions
    FOR INSERT TO authenticated WITH CHECK (submitted_by = auth.uid());
CREATE POLICY word_submissions_read ON word_submissions
    FOR SELECT USING (submitted_by = auth.uid() OR is_dialect_admin(dialect_id));
CREATE POLICY word_submissions_admin_write ON word_submissions
    FOR UPDATE USING (is_dialect_admin(dialect_id));
CREATE POLICY word_submissions_admin_delete ON word_submissions
    FOR DELETE USING (is_dialect_admin(dialect_id));

-- translation_requests: publieke historie + eigen aanvragen + admin
CREATE POLICY translation_requests_read ON translation_requests
    FOR SELECT USING (
        (status = 'translated' AND is_public)
        OR requester_id = auth.uid()
        OR is_dialect_admin(dialect_id)
    );
CREATE POLICY translation_requests_insert ON translation_requests
    FOR INSERT TO authenticated
    WITH CHECK (requester_id = auth.uid() AND status = 'pending');
CREATE POLICY translation_requests_admin_update ON translation_requests
    FOR UPDATE USING (is_dialect_admin(dialect_id));
CREATE POLICY translation_requests_admin_delete ON translation_requests
    FOR DELETE USING (is_dialect_admin(dialect_id));

-- ── Seed: het eerste dialect ────────────────────────────────
INSERT INTO dialects (slug, name, region, status)
VALUES ('kessels', 'Kessels', 'Kessel (Limburg)', 'active');

-- ── Na eerste login handmatig uitvoeren (vervang de UUID's): ──
-- INSERT INTO platform_admins (user_id) VALUES ('<user-id-Mark>');
-- INSERT INTO dialect_admins (dialect_id, user_id, role)
-- SELECT id, '<user-id-Ellen>', 'beheerder' FROM dialects WHERE slug = 'kessels';
```

- [ ] **Step 2: Schrijf `supabase/README.md`**

```markdown
# Supabase-migraties

Uitvoeren via het Supabase-dashboard → SQL Editor, in bestandsvolgorde.
Altijd eerst op **plat-test**, daarna pas op **plat-prod**.

Na `0001_init.sql` en de eerste login: voeg jezelf toe aan `platform_admins`
en Ellen aan `dialect_admins` (zie de INSERT-voorbeelden onderaan de migratie;
user-id's staan in Authentication → Users).
```

- [ ] **Step 3: Voer de migratie uit op plat-test** (gebruikershandeling — vraag de gebruiker dit te doen als er geen toegang is)

Run in SQL Editor: inhoud van `0001_init.sql`.
Expected: "Success. No rows returned" en 1 rij in `dialects`.

- [ ] **Step 4: Verifieer RLS anoniem**

Run in SQL Editor:
```sql
SET LOCAL ROLE anon;
SELECT count(*) FROM dialects;             -- verwacht: 1 (kessels is active)
SELECT count(*) FROM translation_requests; -- verwacht: 0, geen fout
RESET ROLE;
```
Expected: geen permission errors; tellingen zoals aangegeven.

- [ ] **Step 5: Commit**

```bash
git add supabase/
git commit -m "feat: databaseschema + RLS voor multi-tenant fundament (migratie 0001)"
```

---

### Task 3: Supabase-client + AuthContext (magic link)

**Files:**
- Create: `src/lib/supabase.js`, `src/lib/email.js`, `src/context/useAuth.js`, `src/context/AuthContext.jsx`, `src/pages/Inloggen.jsx`
- Test: `src/lib/email.test.js`

**Interfaces:**
- Consumes: env `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- Produces: `supabase` (client), `normaliseerEmail(tekst) → string`, `useAuth() → { user, session, laden, uitloggen }`, `<AuthProvider>`, pagina `/inloggen`.

- [ ] **Step 1: Schrijf de failing test `src/lib/email.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { normaliseerEmail } from './email'

describe('normaliseerEmail', () => {
  it('trimt spaties en maakt lowercase', () => {
    expect(normaliseerEmail('  Ellen@Voorbeeld.NL ')).toBe('ellen@voorbeeld.nl')
  })

  it('geeft lege string terug voor null/undefined', () => {
    expect(normaliseerEmail(null)).toBe('')
    expect(normaliseerEmail(undefined)).toBe('')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/email.test.js`
Expected: FAIL — "Failed to load ./email" (module bestaat niet).

- [ ] **Step 3: Schrijf `src/lib/email.js`**

```js
/** Normaliseert een e-mailadres voor login: trim + lowercase. */
export function normaliseerEmail(tekst) {
  return (tekst ?? '').trim().toLowerCase()
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/email.test.js`
Expected: PASS (2 passed).

- [ ] **Step 5: Schrijf `src/lib/supabase.js`**

```js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase omgevingsvariabelen ontbreken. Stel VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY in.')
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
)
```

- [ ] **Step 6: Schrijf `src/context/useAuth.js` en `src/context/AuthContext.jsx`**

`src/context/useAuth.js`:
```js
import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** @returns {{ user: object|null, session: object|null, laden: boolean, uitloggen: () => Promise<void> }} */
export function useAuth() {
  return useContext(AuthContext)
}
```

`src/context/AuthContext.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { AuthContext } from './useAuth'
import { supabase } from '../lib/supabase'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [laden, setLaden] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLaden(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function uitloggen() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ user, session, laden, uitloggen }}>
      {children}
    </AuthContext.Provider>
  )
}
```

- [ ] **Step 7: Schrijf `src/pages/Inloggen.jsx`**

```jsx
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { normaliseerEmail } from '../lib/email'

export default function Inloggen() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'bezig' | 'verstuurd' | 'fout'

  async function verstuurLink(e) {
    e.preventDefault()
    setStatus('bezig')
    const { error } = await supabase.auth.signInWithOtp({
      email: normaliseerEmail(email),
      options: { emailRedirectTo: window.location.origin },
    })
    setStatus(error ? 'fout' : 'verstuurd')
  }

  if (status === 'verstuurd') {
    return (
      <div className="mx-auto max-w-md p-4">
        <h1 className="text-xl font-bold">Kijk in je mail</h1>
        <p className="mt-2">We hebben een inloglink gestuurd naar {normaliseerEmail(email)}.</p>
      </div>
    )
  }

  return (
    <form onSubmit={verstuurLink} className="mx-auto max-w-md p-4">
      <h1 className="text-xl font-bold">Inloggen</h1>
      <p className="mt-2 text-sm">Je krijgt een inloglink per e-mail — geen wachtwoord nodig.</p>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="jouw@email.nl"
        className="mt-4 w-full rounded border p-2"
      />
      <button
        type="submit"
        disabled={status === 'bezig'}
        className="mt-3 w-full rounded bg-emerald-700 p-2 font-semibold text-white disabled:opacity-50"
      >
        {status === 'bezig' ? 'Versturen…' : 'Stuur inloglink'}
      </button>
      {status === 'fout' && <p className="mt-2 text-red-700">Versturen mislukt, probeer het opnieuw.</p>}
    </form>
  )
}
```

- [ ] **Step 8: Verifieer en commit**

Run: `npm test && npm run lint && npm run build`
Expected: alle tests PASS, geen lint-fouten.

```bash
git add src/
git commit -m "feat: supabase-client + auth-context + magic-link inlogpagina"
```

---

### Task 4: Slugify-helper (TDD)

**Files:**
- Create: `src/lib/slugify.js`
- Test: `src/lib/slugify.test.js`

**Interfaces:**
- Produces: `slugify(tekst) → string` — gebruikt door Taak 7 (migratiescript) en latere woordbeheer-fasen.

- [ ] **Step 1: Schrijf de failing test `src/lib/slugify.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { slugify } from './slugify'

describe('slugify', () => {
  it('maakt lowercase en vervangt spaties door streepjes', () => {
    expect(slugify('Sjiek Woord')).toBe('sjiek-woord')
  })

  it('verwijdert diakritieten (dialect heeft veel accenten)', () => {
    expect(slugify('kèl')).toBe('kel')
    expect(slugify('höbbe')).toBe('hobbe')
    expect(slugify("d'n aovend")).toBe('d-n-aovend')
  })

  it('klapt meerdere scheidingstekens samen en trimt streepjes', () => {
    expect(slugify('  wat -- dan?! ')).toBe('wat-dan')
  })

  it('geeft lege string voor lege invoer', () => {
    expect(slugify('')).toBe('')
    expect(slugify(null)).toBe('')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/slugify.test.js`
Expected: FAIL — module bestaat niet.

- [ ] **Step 3: Schrijf `src/lib/slugify.js`**

```js
/** Maakt een URL-slug van een (dialect)woord: lowercase, zonder diakritieten. */
export function slugify(tekst) {
  return (tekst ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // diakritieten strippen
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/slugify.test.js`
Expected: PASS (4 passed).

- [ ] **Step 5: Commit**

```bash
git add src/lib/slugify.js src/lib/slugify.test.js
git commit -m "feat: slugify-helper voor woord-slugs"
```

---

### Task 5: Databaselaag dialecten + woorden

**Files:**
- Create: `src/lib/dialecten.js`, `src/lib/woorden.js`

**Interfaces:**
- Consumes: `supabase` uit Taak 3.
- Produces:
  - `getActieveDialecten() → PostgrestBuilder` (rijen: dialects, gesorteerd op name)
  - `getDialectBySlug(slug) → PostgrestBuilder` (één dialect of error)
  - `PAGINA_GROOTTE` (24)
  - `getWoorden(dialectId, pagina) → PostgrestBuilder` (alfabetisch, gepagineerd, met `count`)
  - `zoekWoorden(dialectId, term) → PostgrestBuilder` (full-text, max 50)
  - `getWoordBySlug(dialectId, woordSlug) → PostgrestBuilder`

Dunne laag zonder eigen logica (LMO-patroon: queries in `lib/`, geen unit-tests op pure doorgeefqueries — gedrag wordt in Taak 6 tegen de test-database geverifieerd).

- [ ] **Step 1: Schrijf `src/lib/dialecten.js`**

```js
import { supabase } from './supabase'

export const getActieveDialecten = () =>
  supabase.from('dialects').select('*').eq('status', 'active').order('name')

export const getDialectBySlug = (slug) =>
  supabase.from('dialects').select('*').eq('slug', slug).single()
```

- [ ] **Step 2: Schrijf `src/lib/woorden.js`**

```js
import { supabase } from './supabase'

export const PAGINA_GROOTTE = 24

// Bladeren: alfabetisch, gepagineerd (pagina is 0-gebaseerd), met totaaltelling.
export const getWoorden = (dialectId, pagina = 0) =>
  supabase
    .from('words')
    .select('id, slug, dialect_word, dutch_meaning', { count: 'exact' })
    .eq('dialect_id', dialectId)
    .eq('status', 'active')
    .order('dialect_word')
    .range(pagina * PAGINA_GROOTTE, (pagina + 1) * PAGINA_GROOTTE - 1)

// Zoeken: full-text op woord + betekenis + voorbeeldzin.
// type 'websearch' maakt gebruikersinvoer veilig voor to_tsquery.
export const zoekWoorden = (dialectId, term) =>
  supabase
    .from('words')
    .select('id, slug, dialect_word, dutch_meaning')
    .eq('dialect_id', dialectId)
    .eq('status', 'active')
    .textSearch('search_vector', term, { type: 'websearch', config: 'simple' })
    .limit(50)

export const getWoordBySlug = (dialectId, woordSlug) =>
  supabase
    .from('words')
    .select('*')
    .eq('dialect_id', dialectId)
    .eq('slug', woordSlug)
    .single()
```

- [ ] **Step 3: Verifieer en commit**

Run: `npm run lint && npm run build`
Expected: geen fouten.

```bash
git add src/lib/dialecten.js src/lib/woorden.js
git commit -m "feat: databaselaag voor dialecten en woordenboek"
```

---

### Task 6: UI — layout, routes, woordenboek

**Files:**
- Create: `src/components/Layout.jsx`, `src/components/Laden.jsx`
- Create: `src/context/DialectContext.jsx`, `src/context/useDialect.js`
- Create: `src/pages/Home.jsx`, `src/pages/Woordenboek.jsx`, `src/pages/Woord.jsx`
- Modify: `src/App.jsx` (routes), `src/App.test.jsx` (route-smoke-test)

**Interfaces:**
- Consumes: Taak 3 (`AuthProvider`, `useAuth`), Taak 5 (databaselaag).
- Produces: routes `/`, `/inloggen`, `/:dialectSlug/woordenboek`, `/:dialectSlug/woord/:woordSlug`; `useDialect() → { dialect }`.

*Opmerking: dit is functionele basis-UI met sobere Tailwind-opmaak. Het echte UI-design is een aparte design-stap (spec §2) en mag deze structuur later herstylen.*

- [ ] **Step 1: Schrijf `src/components/Laden.jsx` en `src/components/Layout.jsx`**

`src/components/Laden.jsx`:
```jsx
export default function Laden() {
  return <p className="p-4 text-center text-gray-500">Laden…</p>
}
```

`src/components/Layout.jsx`:
```jsx
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Layout() {
  const { user, uitloggen } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 border-b bg-white">
        <nav className="mx-auto flex max-w-3xl items-center justify-between p-3">
          <Link to="/" className="text-lg font-bold">Plat!</Link>
          {user ? (
            <button onClick={uitloggen} className="text-sm underline">Uitloggen</button>
          ) : (
            <Link to="/inloggen" className="text-sm underline">Inloggen</Link>
          )}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <Outlet />
      </main>
      <footer className="border-t p-3 text-center text-xs text-gray-500">
        Plat! v{__APP_VERSION__}
      </footer>
    </div>
  )
}
```

- [ ] **Step 2: Schrijf `src/context/useDialect.js` en `src/context/DialectContext.jsx`**

`src/context/useDialect.js`:
```js
import { createContext, useContext } from 'react'

export const DialectContext = createContext(null)

/** @returns {{ dialect: { id: string, slug: string, name: string, region: string|null } }} */
export function useDialect() {
  return useContext(DialectContext)
}
```

`src/context/DialectContext.jsx` (laadt het dialect uit de URL-slug; 404-melding als het niet bestaat):
```jsx
import { useEffect, useState } from 'react'
import { Outlet, useParams, Link } from 'react-router-dom'
import { DialectContext } from './useDialect'
import { getDialectBySlug } from '../lib/dialecten'
import Laden from '../components/Laden'

export function DialectProvider() {
  const { dialectSlug } = useParams()
  const [dialect, setDialect] = useState(null)
  const [laden, setLaden] = useState(true)

  useEffect(() => {
    setLaden(true)
    getDialectBySlug(dialectSlug).then(({ data }) => {
      setDialect(data ?? null)
      setLaden(false)
    })
  }, [dialectSlug])

  if (laden) return <Laden />
  if (!dialect) {
    return (
      <div className="p-4">
        <p>Dit dialect bestaat niet (meer).</p>
        <Link to="/" className="underline">Terug naar het overzicht</Link>
      </div>
    )
  }

  return (
    <DialectContext.Provider value={{ dialect }}>
      <Outlet />
    </DialectContext.Provider>
  )
}
```

- [ ] **Step 3: Schrijf `src/pages/Home.jsx`**

```jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActieveDialecten } from '../lib/dialecten'
import Laden from '../components/Laden'

export default function Home() {
  const [dialecten, setDialecten] = useState(null)

  useEffect(() => {
    getActieveDialecten().then(({ data }) => setDialecten(data ?? []))
  }, [])

  if (!dialecten) return <Laden />

  return (
    <div>
      <h1 className="text-2xl font-bold">Plat!</h1>
      <p className="mt-2">Woordenboek en vertalingen voor jouw dialect.</p>
      <ul className="mt-4 space-y-2">
        {dialecten.map((d) => (
          <li key={d.id}>
            <Link
              to={`/${d.slug}/woordenboek`}
              className="block rounded border p-3 hover:bg-gray-50"
            >
              <span className="font-semibold">{d.name}</span>
              {d.region && <span className="ml-2 text-sm text-gray-500">{d.region}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

- [ ] **Step 4: Schrijf `src/pages/Woordenboek.jsx`** (zoeken met 250ms debounce + alfabetisch bladeren)

```jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getWoorden, zoekWoorden, PAGINA_GROOTTE } from '../lib/woorden'
import Laden from '../components/Laden'

export default function Woordenboek() {
  const { dialect } = useDialect()
  const [zoekterm, setZoekterm] = useState('')
  const [pagina, setPagina] = useState(0)
  const [woorden, setWoorden] = useState(null)
  const [totaal, setTotaal] = useState(0)

  // Zoeken (debounced) of bladeren, afhankelijk van of er een zoekterm staat.
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (zoekterm.trim()) {
        const { data } = await zoekWoorden(dialect.id, zoekterm.trim())
        setWoorden(data ?? [])
      } else {
        const { data, count } = await getWoorden(dialect.id, pagina)
        setWoorden(data ?? [])
        setTotaal(count ?? 0)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [dialect.id, zoekterm, pagina])

  const laatstePagina = Math.max(0, Math.ceil(totaal / PAGINA_GROOTTE) - 1)

  return (
    <div>
      <h1 className="text-2xl font-bold">{dialect.name} woordenboek</h1>
      <input
        type="search"
        value={zoekterm}
        onChange={(e) => { setZoekterm(e.target.value); setPagina(0) }}
        placeholder="Zoek een woord of betekenis…"
        className="mt-4 w-full rounded border p-2"
      />
      {!woorden ? (
        <Laden />
      ) : woorden.length === 0 ? (
        <p className="mt-4 text-gray-500">Geen woorden gevonden.</p>
      ) : (
        <ul className="mt-4 divide-y">
          {woorden.map((w) => (
            <li key={w.id}>
              <Link to={`/${dialect.slug}/woord/${w.slug}`} className="block p-2 hover:bg-gray-50">
                <span className="font-semibold">{w.dialect_word}</span>
                <span className="ml-2 text-gray-600">{w.dutch_meaning}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!zoekterm.trim() && totaal > PAGINA_GROOTTE && (
        <div className="mt-4 flex items-center justify-between">
          <button
            disabled={pagina === 0}
            onClick={() => setPagina(pagina - 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Vorige
          </button>
          <span className="text-sm text-gray-500">
            Pagina {pagina + 1} van {laatstePagina + 1}
          </span>
          <button
            disabled={pagina >= laatstePagina}
            onClick={() => setPagina(pagina + 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Volgende
          </button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 5: Schrijf `src/pages/Woord.jsx`**

```jsx
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDialect } from '../context/useDialect'
import { getWoordBySlug } from '../lib/woorden'
import Laden from '../components/Laden'

export default function Woord() {
  const { dialect } = useDialect()
  const { woordSlug } = useParams()
  const [woord, setWoord] = useState(undefined) // undefined = laden, null = niet gevonden

  useEffect(() => {
    getWoordBySlug(dialect.id, woordSlug).then(({ data }) => setWoord(data ?? null))
  }, [dialect.id, woordSlug])

  if (woord === undefined) return <Laden />
  if (woord === null) {
    return (
      <div>
        <p>Dit woord bestaat niet (meer).</p>
        <Link to={`/${dialect.slug}/woordenboek`} className="underline">Terug naar het woordenboek</Link>
      </div>
    )
  }

  return (
    <article>
      <h1 className="text-3xl font-bold">{woord.dialect_word}</h1>
      {woord.part_of_speech && <p className="text-sm italic text-gray-500">{woord.part_of_speech}</p>}
      <p className="mt-3 text-lg">{woord.dutch_meaning}</p>
      {woord.example_sentence && (
        <blockquote className="mt-4 border-l-4 pl-3 italic">{woord.example_sentence}</blockquote>
      )}
      {woord.etymology && (
        <section className="mt-4">
          <h2 className="font-semibold">Herkomst</h2>
          <p>{woord.etymology}</p>
        </section>
      )}
      <Link to={`/${dialect.slug}/woordenboek`} className="mt-6 inline-block underline">
        ← Woordenboek
      </Link>
    </article>
  )
}
```

- [ ] **Step 6: Vervang `src/App.jsx` door de routes**

```jsx
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DialectProvider } from './context/DialectContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Inloggen from './pages/Inloggen'
import Woordenboek from './pages/Woordenboek'
import Woord from './pages/Woord'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/inloggen" element={<Inloggen />} />
          <Route path="/:dialectSlug" element={<DialectProvider />}>
            <Route path="woordenboek" element={<Woordenboek />} />
            <Route path="woord/:woordSlug" element={<Woord />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
```

- [ ] **Step 7: Werk `src/App.test.jsx` bij** (App heeft nu een Router + Supabase-mock nodig)

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('./lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [] }),
    }),
  },
}))

import App from './App'

describe('App', () => {
  it('rendert de laag met app-naam op de homepagina', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    )
    expect(await screen.findByText('Plat!', { selector: 'a' })).toBeTruthy()
  })
})
```

Let op: `src/main.jsx` levert de echte `BrowserRouter`; de test gebruikt `MemoryRouter`.

- [ ] **Step 8: Run alle tests**

Run: `npm test && npm run lint && npm run build`
Expected: alle tests PASS, geen lint-fouten.

- [ ] **Step 9: Handmatige verificatie tegen plat-test**

1. Zet in `.env.local` de URL + anon key van plat-test.
2. Voeg in de SQL Editor 2 testwoorden toe:
```sql
INSERT INTO words (dialect_id, slug, dialect_word, dutch_meaning, example_sentence)
SELECT id, 'sjoon', 'sjoon', 'mooi', 'Wat ein sjoon medje.' FROM dialects WHERE slug = 'kessels';
INSERT INTO words (dialect_id, slug, dialect_word, dutch_meaning)
SELECT id, 'kal', 'kal', 'praat, gesprek' FROM dialects WHERE slug = 'kessels';
```
3. Run: `npm run dev` en controleer: home toont "Kessels" → woordenboek toont 2 woorden → zoeken op "mooi" vindt "sjoon" → woordpagina `/kessels/woord/sjoon` toont voorbeeldzin → inloggen stuurt een magic link naar je eigen mailadres en na klikken toont de header "Uitloggen".

- [ ] **Step 10: Commit**

```bash
git add src/
git commit -m "feat: woordenboek-UI met dialect-routes, zoeken en bladeren"
```

---

### Task 7: Kessels-datamigratie

**Files:**
- Create: `scripts/kessels-mapping.mjs` (pure mapfuncties)
- Create: `scripts/migreer-kessels.mjs` (uitvoerend script)
- Test: `scripts/kessels-mapping.test.mjs`

**Interfaces:**
- Consumes: oude tabellen `kessels.words` en `kessels.submissions` (schema zie hieronder in de mapfuncties); nieuwe tabellen uit Taak 2.
- Produces: `mapWoord(oudeRij, dialectId) → object` (rij voor `words`), `mapInzending(oudeRij, dialectId) → { tabel: 'word_submissions'|'translation_requests', rij: object }`.
- Env voor het script: `KESSELS_SUPABASE_URL`, `KESSELS_SERVICE_ROLE_KEY`, `PLAT_SUPABASE_URL`, `PLAT_SERVICE_ROLE_KEY`.

**Mapping-beslissingen (uit de spec + veilige defaults):**
- Gemigreerde vertaalaanvragen krijgen `is_public = false` (de oude site had geen publieke zinnen-historie; Ellen kan later per stuk publiceren). `training_eligible` gaat 1-op-1 mee.
- `requester_id`/`submitted_by` worden `NULL` (oude inzenders hebben geen account).
- Oude status `approved` op een zin wordt `translated`; `corrected_text` wordt `translated_text`.

- [ ] **Step 1: Schrijf de failing test `scripts/kessels-mapping.test.mjs`**

```js
import { describe, it, expect } from 'vitest'
import { mapWoord, mapInzending } from './kessels-mapping.mjs'

const DIALECT_ID = 'd1a1e0c7-0000-0000-0000-000000000001'

describe('mapWoord', () => {
  it('zet een oud woord om naar een nieuwe words-rij', () => {
    const oud = {
      slug: 'sjoon',
      kessels_word: 'sjoon',
      dutch_meaning: 'mooi',
      example_sentence: 'Wat ein sjoon medje.',
      etymology: null,
      part_of_speech: 'bijvoeglijk nw.',
      status: 'active',
      created_at: '2026-05-23T10:00:00Z',
    }
    expect(mapWoord(oud, DIALECT_ID)).toEqual({
      dialect_id: DIALECT_ID,
      slug: 'sjoon',
      dialect_word: 'sjoon',
      dutch_meaning: 'mooi',
      example_sentence: 'Wat ein sjoon medje.',
      etymology: null,
      part_of_speech: 'bijvoeglijk nw.',
      status: 'active',
      created_at: '2026-05-23T10:00:00Z',
    })
  })
})

describe('mapInzending', () => {
  it('zet een goedgekeurde zin om naar een translated, niet-publieke aanvraag', () => {
    const oud = {
      submission_type: 'sentence',
      original_text: 'Wat een mooi meisje.',
      corrected_text: 'Wat ein sjoon medje.',
      context_note: 'voor een kaartje',
      status: 'approved',
      rejection_reason: null,
      training_eligible: true,
      approved_at: '2026-05-24T10:00:00Z',
      created_at: '2026-05-23T10:00:00Z',
    }
    expect(mapInzending(oud, DIALECT_ID)).toEqual({
      tabel: 'translation_requests',
      rij: {
        dialect_id: DIALECT_ID,
        requester_id: null,
        source_text: 'Wat een mooi meisje.',
        context_note: 'voor een kaartje',
        status: 'translated',
        translated_text: 'Wat ein sjoon medje.',
        translated_at: '2026-05-24T10:00:00Z',
        rejection_reason: null,
        is_public: false,
        training_eligible: true,
        created_at: '2026-05-23T10:00:00Z',
      },
    })
  })

  it('zet een pending zin om met status pending', () => {
    const oud = {
      submission_type: 'sentence',
      original_text: 'Tot morgen!',
      corrected_text: null,
      context_note: null,
      status: 'pending',
      rejection_reason: null,
      training_eligible: false,
      approved_at: null,
      created_at: '2026-05-23T10:00:00Z',
    }
    const { tabel, rij } = mapInzending(oud, DIALECT_ID)
    expect(tabel).toBe('translation_requests')
    expect(rij.status).toBe('pending')
    expect(rij.translated_text).toBe(null)
  })

  it('zet een woord-inzending om naar word_submissions', () => {
    const oud = {
      submission_type: 'word',
      original_text: 'kal',
      corrected_text: 'kal',
      context_note: 'praat',
      status: 'approved',
      rejection_reason: null,
      training_eligible: false,
      approved_at: '2026-05-24T10:00:00Z',
      created_at: '2026-05-23T10:00:00Z',
    }
    expect(mapInzending(oud, DIALECT_ID)).toEqual({
      tabel: 'word_submissions',
      rij: {
        dialect_id: DIALECT_ID,
        submitted_by: null,
        original_word: 'kal',
        dutch_meaning: null,
        context_note: 'praat',
        status: 'approved',
        rejection_reason: null,
        created_at: '2026-05-23T10:00:00Z',
      },
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run scripts/kessels-mapping.test.mjs`
Expected: FAIL — module bestaat niet.

- [ ] **Step 3: Schrijf `scripts/kessels-mapping.mjs`**

```js
// Pure mapfuncties oud Kessels-schema → nieuw Plat!-schema.
// Los van het uitvoerende script zodat ze unit-testbaar zijn.

export function mapWoord(oud, dialectId) {
  return {
    dialect_id: dialectId,
    slug: oud.slug,
    dialect_word: oud.kessels_word,
    dutch_meaning: oud.dutch_meaning,
    example_sentence: oud.example_sentence ?? null,
    etymology: oud.etymology ?? null,
    part_of_speech: oud.part_of_speech ?? null,
    status: oud.status,
    created_at: oud.created_at,
  }
}

export function mapInzending(oud, dialectId) {
  if (oud.submission_type === 'word') {
    return {
      tabel: 'word_submissions',
      rij: {
        dialect_id: dialectId,
        submitted_by: null,
        original_word: oud.original_text,
        dutch_meaning: null,
        context_note: oud.context_note ?? null,
        status: oud.status,
        rejection_reason: oud.rejection_reason ?? null,
        created_at: oud.created_at,
      },
    }
  }

  const vertaald = oud.status === 'approved'
  return {
    tabel: 'translation_requests',
    rij: {
      dialect_id: dialectId,
      requester_id: null,
      source_text: oud.original_text,
      context_note: oud.context_note ?? null,
      status: vertaald ? 'translated' : oud.status,
      translated_text: vertaald ? oud.corrected_text : null,
      translated_at: vertaald ? oud.approved_at : null,
      rejection_reason: oud.rejection_reason ?? null,
      is_public: false, // oude site had geen publieke zinnen-historie; veilig default
      training_eligible: oud.training_eligible ?? false,
      created_at: oud.created_at,
    },
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run scripts/kessels-mapping.test.mjs`
Expected: PASS (4 passed).

- [ ] **Step 5: Schrijf `scripts/migreer-kessels.mjs`**

```js
// Eenmalige datamigratie: oud Kessels-Supabase-project → nieuw Plat!-project.
// Draaien: node scripts/migreer-kessels.mjs
// Vereist env: KESSELS_SUPABASE_URL, KESSELS_SERVICE_ROLE_KEY,
//              PLAT_SUPABASE_URL, PLAT_SERVICE_ROLE_KEY
// Idempotent genoeg voor herhaald draaien tegen een lege doel-database;
// bij een tweede run op gevulde data weigeren de UNIQUE-constraints dubbele woorden.
import { createClient } from '@supabase/supabase-js'
import { mapWoord, mapInzending } from './kessels-mapping.mjs'

const vereist = ['KESSELS_SUPABASE_URL', 'KESSELS_SERVICE_ROLE_KEY', 'PLAT_SUPABASE_URL', 'PLAT_SERVICE_ROLE_KEY']
for (const naam of vereist) {
  if (!process.env[naam]) {
    console.error(`Ontbrekende omgevingsvariabele: ${naam}`)
    process.exit(1)
  }
}

const oud = createClient(process.env.KESSELS_SUPABASE_URL, process.env.KESSELS_SERVICE_ROLE_KEY, {
  db: { schema: 'kessels' },
})
const nieuw = createClient(process.env.PLAT_SUPABASE_URL, process.env.PLAT_SERVICE_ROLE_KEY)

function stopBijFout(stap, error) {
  if (error) {
    console.error(`Fout bij ${stap}:`, error.message)
    process.exit(1)
  }
}

// 1. Doel-dialect opzoeken
const { data: dialect, error: dialectFout } = await nieuw
  .from('dialects').select('id').eq('slug', 'kessels').single()
stopBijFout('dialect opzoeken (draai eerst migratie 0001)', dialectFout)

// 2. Woorden
const { data: woorden, error: woordenFout } = await oud.from('words').select('*')
stopBijFout('oude woorden lezen', woordenFout)
if (woorden.length > 0) {
  const { error } = await nieuw.from('words').insert(woorden.map((w) => mapWoord(w, dialect.id)))
  stopBijFout('woorden invoegen', error)
}
console.log(`Woorden gemigreerd: ${woorden.length}`)

// 3. Inzendingen (zinnen → translation_requests, woorden → word_submissions)
const { data: inzendingen, error: inzendFout } = await oud.from('submissions').select('*')
stopBijFout('oude inzendingen lezen', inzendFout)
const perTabel = { translation_requests: [], word_submissions: [] }
for (const rij of inzendingen) {
  const { tabel, rij: nieuweRij } = mapInzending(rij, dialect.id)
  perTabel[tabel].push(nieuweRij)
}
for (const [tabel, rijen] of Object.entries(perTabel)) {
  if (rijen.length > 0) {
    const { error } = await nieuw.from(tabel).insert(rijen)
    stopBijFout(`${tabel} invoegen`, error)
  }
  console.log(`${tabel} gemigreerd: ${rijen.length}`)
}

// 4. Controle-tellingen
const { count: aantalWoorden } = await nieuw.from('words').select('*', { count: 'exact', head: true })
console.log(`Controle — woorden in doel-database: ${aantalWoorden}`)
console.log('Klaar. Controleer de aantallen tegen het oude project.')
```

- [ ] **Step 6: Draai de migratie tegen plat-test** (gebruikershandeling voor de keys)

Run:
```bash
KESSELS_SUPABASE_URL=… KESSELS_SERVICE_ROLE_KEY=… \
PLAT_SUPABASE_URL=… PLAT_SERVICE_ROLE_KEY=… \
node scripts/migreer-kessels.mjs
```
Expected: tellingen per tabel, geen fouten. Verifieer daarna in de app (dev-server): het volledige Kessels-woordenboek is zichtbaar en doorzoekbaar. Verwijder eventueel eerst de 2 testwoorden uit Taak 6 (`DELETE FROM words WHERE slug IN ('sjoon','kal');`) als die botsen met echte data.

- [ ] **Step 7: Commit**

```bash
git add scripts/
git commit -m "feat: datamigratiescript oud Kessels-project naar Plat!"
```

---

### Task 8: Vercel-deploy

**Files:**
- Create: `vercel.json`
- Create: `README.md`

**Interfaces:**
- Consumes: build uit Taak 1, env-variabelen uit Taak 3.
- Produces: productie-URL met de werkende app.

- [ ] **Step 1: Schrijf `vercel.json`** (SPA-rewrite; `api/` uitgezonderd voor fase 2+)

```json
{
  "rewrites": [
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
```

- [ ] **Step 2: Schrijf `README.md`**

```markdown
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
```

- [ ] **Step 3: Koppel de repo aan Vercel** (gebruikershandeling)

In het Vercel-dashboard: New Project → importeer `mwevromans/plat` → framework "Vite" → zet env-vars `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` (waarden van **plat-prod**; draai migratie 0001 + datamigratie ook op prod). In Supabase (plat-prod): Authentication → URL Configuration → zet de Vercel-URL als Site URL (anders wijzen magic links naar localhost).

- [ ] **Step 4: Verifieer productie**

Open de Vercel-URL: home toont "Kessels", woordenboek doorzoekbaar, woordpagina's laden ook bij directe URL (SPA-rewrite), magic-link login werkt op de productie-URL.

- [ ] **Step 5: Commit + push**

```bash
git add vercel.json README.md
git commit -m "feat: vercel-configuratie + README"
git push origin main
```

---

## Fase-1 acceptatie (uit de spec)

*Verifieer: Kessels-woordenboek doorzoekbaar op web* — afgedekt door Taak 6 stap 9 (test-omgeving) en Taak 8 stap 4 (productie). Daarmee is fase 1 klaar; fase 2 (vertaalwachtrij + e-mail) krijgt een eigen plan.
