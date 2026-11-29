-- ============================================================================
-- V16 - Metas financeiras persistentes (M08)
--
-- Valores são informados pelo usuário. Não há movimentação bancária real.
-- current_amount é um cache transacional derivado de initial_amount + entradas.
-- ============================================================================

CREATE TABLE investfacil.financial_goals (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    title           varchar(120) NOT NULL,
    category        varchar(30) NOT NULL
                    CONSTRAINT ck_goal_category CHECK (category IN (
                        'EMERGENCY', 'SAVINGS', 'PURCHASE', 'EDUCATION',
                        'TRAVEL', 'DEBT', 'INVESTMENT', 'CUSTOM')),
    target_amount   numeric(15, 2) NOT NULL
                    CONSTRAINT ck_goal_target CHECK (target_amount > 0),
    initial_amount  numeric(15, 2) NOT NULL DEFAULT 0
                    CONSTRAINT ck_goal_initial CHECK (initial_amount >= 0),
    current_amount  numeric(15, 2) NOT NULL DEFAULT 0
                    CONSTRAINT ck_goal_current CHECK (current_amount >= 0),
    target_date     date,
    priority        varchar(10) NOT NULL DEFAULT 'MEDIUM'
                    CONSTRAINT ck_goal_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    status          varchar(12) NOT NULL DEFAULT 'ACTIVE'
                    CONSTRAINT ck_goal_status CHECK (status IN ('ACTIVE', 'PAUSED', 'COMPLETED')),
    notes           varchar(500),
    completed_at    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_goals_user_status ON investfacil.financial_goals (user_id, status, updated_at DESC);

CREATE TABLE investfacil.financial_goal_entries (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id     uuid NOT NULL REFERENCES investfacil.financial_goals (id) ON DELETE CASCADE,
    user_id     uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    kind        varchar(16) NOT NULL
                CONSTRAINT ck_goal_entry_kind CHECK (kind IN ('CONTRIBUTION', 'WITHDRAWAL')),
    amount      numeric(15, 2) NOT NULL
                CONSTRAINT ck_goal_entry_amount CHECK (amount > 0),
    occurred_at timestamptz NOT NULL DEFAULT now(),
    note        varchar(300),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_goal_entries_goal ON investfacil.financial_goal_entries (goal_id, occurred_at DESC);
CREATE INDEX ix_goal_entries_user ON investfacil.financial_goal_entries (user_id, occurred_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.financial_goals TO investfacil_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.financial_goal_entries TO investfacil_app;

ALTER TABLE investfacil.financial_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.financial_goals FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.financial_goal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.financial_goal_entries FORCE ROW LEVEL SECURITY;

CREATE POLICY s24_goal_owner ON investfacil.financial_goals
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_goal_entry_owner ON investfacil.financial_goal_entries
    FOR ALL TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_migration_all ON investfacil.financial_goals
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);

CREATE POLICY s24_migration_all ON investfacil.financial_goal_entries
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
