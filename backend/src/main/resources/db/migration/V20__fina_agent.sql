-- ============================================================================
-- V20 - Fina: agente financeiro contextual
--
-- Conversas, mensagens, insights e preferências da assistente. Os dados são
-- privados por usuário; nenhuma tabela é exposta via PostgREST. A IA recebe
-- apenas um contexto agregado e limitado, nunca o banco inteiro.
-- ============================================================================

CREATE TABLE investfacil.fina_conversations (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    title           varchar(120) NOT NULL DEFAULT 'Conversa com a Fina',
    archived        boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_fina_conversations_user
    ON investfacil.fina_conversations (user_id, updated_at DESC);

CREATE TABLE investfacil.fina_messages (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id uuid NOT NULL REFERENCES investfacil.fina_conversations (id) ON DELETE CASCADE,
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    role            varchar(12) NOT NULL
                    CONSTRAINT ck_fina_message_role CHECK (role IN ('USER', 'ASSISTANT', 'SYSTEM')),
    content         text NOT NULL,
    metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_fina_messages_conversation
    ON investfacil.fina_messages (conversation_id, created_at);
CREATE INDEX ix_fina_messages_user
    ON investfacil.fina_messages (user_id, created_at DESC);

CREATE TABLE investfacil.fina_insights (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    kind            varchar(48) NOT NULL,
    severity        varchar(16) NOT NULL DEFAULT 'INFO'
                    CONSTRAINT ck_fina_insight_severity CHECK (severity IN ('INFO', 'POSITIVE', 'ATTENTION')),
    title           varchar(160) NOT NULL,
    body            varchar(800) NOT NULL,
    evidence        jsonb NOT NULL DEFAULT '{}'::jsonb,
    dedupe_key      varchar(160) NOT NULL,
    period_start    date,
    period_end      date,
    status          varchar(12) NOT NULL DEFAULT 'NEW'
                    CONSTRAINT ck_fina_insight_status CHECK (status IN ('NEW', 'READ', 'DISMISSED')),
    generated_at    timestamptz NOT NULL DEFAULT now(),
    read_at         timestamptz,
    pushed_at       timestamptz,
    CONSTRAINT ux_fina_insight_dedupe UNIQUE (user_id, dedupe_key)
);
CREATE INDEX ix_fina_insights_user
    ON investfacil.fina_insights (user_id, generated_at DESC);
CREATE INDEX ix_fina_insights_unread
    ON investfacil.fina_insights (user_id, generated_at DESC)
    WHERE status = 'NEW';

CREATE TABLE investfacil.fina_preferences (
    user_id             uuid PRIMARY KEY REFERENCES investfacil.users (id) ON DELETE CASCADE,
    proactive_insights  boolean NOT NULL DEFAULT true,
    push_enabled        boolean NOT NULL DEFAULT true,
    frequency           varchar(12) NOT NULL DEFAULT 'WEEKLY'
                        CONSTRAINT ck_fina_frequency CHECK (frequency IN ('DAILY', 'WEEKLY', 'OFF')),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.fina_conversations TO investfacil_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.fina_messages TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.fina_insights TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.fina_preferences TO investfacil_app;

ALTER TABLE investfacil.fina_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_messages FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_insights FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.fina_preferences FORCE ROW LEVEL SECURITY;

CREATE POLICY s24_fina_conversations_owner ON investfacil.fina_conversations
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_fina_messages_owner ON investfacil.fina_messages
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_fina_insights_owner ON investfacil.fina_insights
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_fina_preferences_owner ON investfacil.fina_preferences
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_migration_all ON investfacil.fina_conversations
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.fina_messages
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.fina_insights
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.fina_preferences
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);

-- A fila de push passa a aceitar insights da Fina.
ALTER TABLE investfacil.push_deliveries
    DROP CONSTRAINT IF EXISTS push_deliveries_kind_check;
ALTER TABLE investfacil.push_deliveries
    ADD CONSTRAINT push_deliveries_kind_check
    CHECK (kind IN ('ACHIEVEMENT', 'LEVEL_UP', 'REMINDER', 'TEST', 'FINA_INSIGHT'));
