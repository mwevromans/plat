-- =============================================================
-- Plat! — migratie 0002 (fase 3: AI-testmodus)
-- ai_drafts: AI-conceptvertalingen, alleen zichtbaar voor beheerders (B3.1)
-- ai_calls: kostenlog per AI-aanroep
-- Schrijven gebeurt uitsluitend server-side met de service role.
-- =============================================================

CREATE TABLE ai_drafts (
    request_id  uuid PRIMARY KEY REFERENCES translation_requests ON DELETE CASCADE,
    dialect_id  uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    draft       text NOT NULL,
    meta        jsonb NOT NULL DEFAULT '{}',
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_calls (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dialect_id   uuid NOT NULL REFERENCES dialects ON DELETE CASCADE,
    request_id   uuid REFERENCES translation_requests ON DELETE SET NULL,
    called_by    uuid REFERENCES auth.users,
    provider     text NOT NULL,             -- 'anthropic' | 'openai_compatible'
    model        text NOT NULL,
    tokens_in    integer,
    tokens_out   integer,
    cost_usd     numeric(10,6),             -- NULL als prijs onbekend
    duration_ms  integer,
    ok           boolean NOT NULL DEFAULT true,
    error_text   text,
    created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_calls_dialect_idx ON ai_calls (dialect_id, created_at);

ALTER TABLE ai_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_calls  ENABLE ROW LEVEL SECURITY;

-- Alleen beheerders van het dialect mogen lezen; schrijven kan alleen de service role (bypass RLS)
CREATE POLICY ai_drafts_admin_read ON ai_drafts
    FOR SELECT USING (is_dialect_admin(dialect_id));
CREATE POLICY ai_calls_admin_read ON ai_calls
    FOR SELECT USING (is_dialect_admin(dialect_id));
