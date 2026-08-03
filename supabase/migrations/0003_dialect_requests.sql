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
