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
    status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'archived')),  -- 'pending' | 'active' | 'archived'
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
    role        text NOT NULL DEFAULT 'beheerder' CHECK (role IN ('beheerder', 'moderator')),  -- 'beheerder' | 'moderator'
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
    status           text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deprecated')),  -- 'active' | 'deprecated'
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
    status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')), -- 'pending' | 'approved' | 'rejected'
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
    status            text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'translated', 'rejected')), -- 'pending' | 'translated' | 'rejected'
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
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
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
    FOR INSERT TO authenticated
    WITH CHECK (submitted_by = auth.uid() AND status = 'pending' AND word_id IS NULL);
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
    WITH CHECK (
        requester_id = auth.uid() AND status = 'pending'
        AND training_eligible = false AND translated_text IS NULL
        AND translated_by IS NULL AND translated_at IS NULL
    );
CREATE POLICY translation_requests_admin_update ON translation_requests
    FOR UPDATE USING (is_dialect_admin(dialect_id));
CREATE POLICY translation_requests_admin_delete ON translation_requests
    FOR DELETE USING (is_dialect_admin(dialect_id));

-- dialects: ai_enabled/slug alleen via platform-beheer (service role / SQL editor) wijzigen —
-- dialect-admins mogen alleen de onderstaande kolommen updaten.
REVOKE UPDATE ON dialects FROM authenticated;
GRANT UPDATE (name, region, status) ON dialects TO authenticated;

-- ── Seed: het eerste dialect ────────────────────────────────
INSERT INTO dialects (slug, name, region, status)
VALUES ('kessels', 'Kessels', 'Kessel (Limburg)', 'active');

-- ── Na eerste login handmatig uitvoeren (vervang de UUID's): ──
-- INSERT INTO platform_admins (user_id) VALUES ('<user-id-Mark>');
-- INSERT INTO dialect_admins (dialect_id, user_id, role)
-- SELECT id, '<user-id-Ellen>', 'beheerder' FROM dialects WHERE slug = 'kessels';
