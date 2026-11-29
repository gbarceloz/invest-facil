-- ============================================================================
-- V17 - Paper trading (M10)
--
-- Carteira, posições e ledger de ordens simuladas. Nenhum valor é real.
-- Preços são registrados no momento da operação com fonte e timestamp.
-- ============================================================================

CREATE TABLE investfacil.paper_portfolios (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    name            varchar(120) NOT NULL,
    initial_balance numeric(15, 2) NOT NULL CHECK (initial_balance > 0),
    cash_balance    numeric(15, 2) NOT NULL CHECK (cash_balance >= 0),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    reset_at        timestamptz
);
CREATE INDEX ix_paper_portfolios_user ON investfacil.paper_portfolios (user_id, updated_at DESC);

CREATE TABLE investfacil.paper_positions (
    portfolio_id uuid NOT NULL REFERENCES investfacil.paper_portfolios (id) ON DELETE CASCADE,
    user_id      uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    symbol       varchar(16) NOT NULL,
    quantity     numeric(20, 8) NOT NULL CHECK (quantity > 0),
    avg_price    numeric(20, 2) NOT NULL CHECK (avg_price > 0),
    realized_pnl numeric(15, 2) NOT NULL DEFAULT 0,
    updated_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (portfolio_id, symbol)
);
CREATE INDEX ix_paper_positions_user ON investfacil.paper_positions (user_id);

CREATE TABLE investfacil.paper_orders (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id    uuid NOT NULL REFERENCES investfacil.paper_portfolios (id) ON DELETE CASCADE,
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    idempotency_key varchar(80) NOT NULL,
    symbol          varchar(16) NOT NULL,
    asset_name      varchar(80) NOT NULL,
    side            varchar(8) NOT NULL CHECK (side IN ('BUY', 'SELL')),
    quantity        numeric(20, 8) NOT NULL CHECK (quantity > 0),
    price           numeric(20, 2) NOT NULL CHECK (price > 0),
    currency        varchar(8) NOT NULL DEFAULT 'BRL',
    price_source    varchar(80) NOT NULL,
    price_at        timestamptz NOT NULL,
    fees            numeric(15, 2) NOT NULL DEFAULT 0 CHECK (fees >= 0),
    realized_pnl    numeric(15, 2),
    cash_after      numeric(15, 2) NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_paper_order_idempotency UNIQUE (portfolio_id, idempotency_key)
);
CREATE INDEX ix_paper_orders_portfolio ON investfacil.paper_orders (portfolio_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.paper_portfolios TO investfacil_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.paper_positions TO investfacil_app;
GRANT SELECT, INSERT ON investfacil.paper_orders TO investfacil_app;

ALTER TABLE investfacil.paper_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.paper_portfolios FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.paper_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.paper_positions FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.paper_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.paper_orders FORCE ROW LEVEL SECURITY;

CREATE POLICY s24_paper_portfolio_owner ON investfacil.paper_portfolios
    FOR ALL TO investfacil_app USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());
CREATE POLICY s24_paper_position_owner ON investfacil.paper_positions
    FOR ALL TO investfacil_app USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());
CREATE POLICY s24_paper_order_owner ON investfacil.paper_orders
    FOR ALL TO investfacil_app USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());
CREATE POLICY s24_migration_all ON investfacil.paper_portfolios
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.paper_positions
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY s24_migration_all ON investfacil.paper_orders
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
