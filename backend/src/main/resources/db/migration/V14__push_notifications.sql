-- ============================================================================
-- V14 — Push notifications (M06)
--
-- Tabelas de dispositivos, preferências e fila de entrega. Nenhum token de
-- FCM/Expo é credencial administrativa; ainda assim, o acesso é restrito ao
-- backend. O schema continua sem exposição via PostgREST (V2).
-- ============================================================================

CREATE TABLE investfacil.push_devices (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES investfacil.users(id) ON DELETE CASCADE,
    provider varchar(16) NOT NULL CHECK (provider IN ('EXPO', 'FCM')),
    platform varchar(16) NOT NULL DEFAULT 'ANDROID'
        CHECK (platform IN ('ANDROID', 'IOS')),
    token text NOT NULL,
    token_hash varchar(64) NOT NULL,
    device_id varchar(128),
    app_version varchar(32),
    locale varchar(16),
    enabled boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    CONSTRAINT push_devices_provider_token_unique UNIQUE (provider, token_hash)
);

CREATE INDEX push_devices_user_enabled_idx
    ON investfacil.push_devices (user_id) WHERE enabled AND revoked_at IS NULL;

CREATE TABLE investfacil.notification_preferences (
    user_id uuid PRIMARY KEY REFERENCES investfacil.users(id) ON DELETE CASCADE,
    achievements boolean NOT NULL DEFAULT true,
    level_up boolean NOT NULL DEFAULT true,
    lesson_reminders boolean NOT NULL DEFAULT false,
    reminder_hour integer NOT NULL DEFAULT 19
        CHECK (reminder_hour BETWEEN 0 AND 23),
    timezone varchar(64) NOT NULL DEFAULT 'America/Sao_Paulo',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE investfacil.push_deliveries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES investfacil.users(id) ON DELETE CASCADE,
    device_id uuid REFERENCES investfacil.push_devices(id) ON DELETE SET NULL,
    kind varchar(32) NOT NULL CHECK (kind IN ('ACHIEVEMENT', 'LEVEL_UP', 'REMINDER', 'TEST')),
    dedupe_key varchar(160) NOT NULL,
    title varchar(120) NOT NULL,
    body varchar(300) NOT NULL,
    data text NOT NULL DEFAULT '{}',
    status varchar(16) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    last_error varchar(300),
    created_at timestamptz NOT NULL DEFAULT now(),
    sent_at timestamptz,
    CONSTRAINT push_deliveries_user_dedupe_unique UNIQUE (user_id, dedupe_key)
);

CREATE INDEX push_deliveries_pending_idx
    ON investfacil.push_deliveries (created_at) WHERE status = 'PENDING';

GRANT SELECT, INSERT, UPDATE ON investfacil.push_devices TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.notification_preferences TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.push_deliveries TO investfacil_app;

ALTER TABLE investfacil.push_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.push_devices FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.notification_preferences FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.push_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.push_deliveries FORCE ROW LEVEL SECURITY;

-- Dono do dispositivo/preferência.
CREATE POLICY s24_push_devices_owner ON investfacil.push_devices
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

-- O scheduler de entrega precisa ler todos os dispositivos habilitados.
CREATE POLICY s24_push_devices_service ON investfacil.push_devices
    FOR SELECT TO investfacil_app USING (true);

CREATE POLICY s24_notification_preferences_owner ON investfacil.notification_preferences
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_notification_preferences_service ON investfacil.notification_preferences
    FOR SELECT TO investfacil_app USING (true);

-- A fila é operada somente pelo backend (sem endpoint de leitura para o app).
CREATE POLICY s24_push_deliveries_service ON investfacil.push_deliveries
    FOR ALL TO investfacil_app USING (true) WITH CHECK (true);

CREATE POLICY s24_migration_all ON investfacil.push_devices
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.notification_preferences
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.push_deliveries
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
