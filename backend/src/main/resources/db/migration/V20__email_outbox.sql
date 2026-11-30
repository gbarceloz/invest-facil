-- ============================================================================
-- V16 - Transactional Outbox persistente de e-mail (SEC-001-19)
--
-- E-mails transacionais (verificação de cadastro/reenvio, reset de senha)
-- deixam de ser enviados dentro da transação de negócio. O evento é
-- enfileirado na MESMA transação que cria o e-mail_token e o usuário; um
-- worker persistente reivindica linhas com FOR UPDATE SKIP LOCKED, chama o
-- provedor FORA de qualquer transação, aplica retry limitado com backoff,
-- recupera SENDING órfão e faz dedupe/idempotência por dedupe_key.
--
-- PRIVACIDADE/SEGURANÇA:
--  * NÃO se persiste o token cru. A outbox guarda apenas referência ao
--    email_tokens (email_token_id); o worker regenera o token_hash e reemite o
--    link no momento do envio (nada de segredo em log).
--  * Nenhuma credencial de provedor é armazenada aqui.
--  * RLS + FORCE + policies mínimas; grants mínimos (SELECT/INSERT/UPDATE;
--    sem DELETE) para o papel de runtime investfacil_app. Schema não exposto
--    via PostgREST (V2).
--  * NÃO aplicar em produção sem autorização; migration local/versionada.
-- ============================================================================

CREATE TABLE investfacil.email_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES investfacil.users(id) ON DELETE CASCADE,
    -- referência ao token em email_tokens; nunca o token cru
    email_token_id uuid REFERENCES investfacil.email_tokens(id) ON DELETE CASCADE,
    email_type varchar(32) NOT NULL
        CHECK (email_type IN ('EMAIL_VERIFY', 'PASSWORD_RESET')),
    -- chave de idempotência/dedupe (ex.: EMAIL_VERIFY:<email_token_id>)
    dedupe_key varchar(200) NOT NULL,
    status varchar(16) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'SENDING', 'SENT', 'FAILED')),
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts >= 1),
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    locked_at timestamptz,
    -- erro sanitizado: sem token, sem PII, truncado
    last_error varchar(300),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    sent_at timestamptz,
    CONSTRAINT email_outbox_dedupe_key_unique UNIQUE (dedupe_key)
);

-- claim de linhas prontas (FOR UPDATE SKIP LOCKED)
CREATE INDEX email_outbox_pending_idx
    ON investfacil.email_outbox (next_attempt_at, created_at)
    WHERE status = 'PENDING';

-- recuperação de SENDING órfão (worker caiu após reivindicar)
CREATE INDEX email_outbox_sending_idx
    ON investfacil.email_outbox (locked_at)
    WHERE status = 'SENDING';

-- grants mínimos: DML mínimo; sem DELETE; nada para PUBLIC
REVOKE ALL ON investfacil.email_outbox FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON investfacil.email_outbox TO investfacil_app;

ALTER TABLE investfacil.email_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.email_outbox FORCE ROW LEVEL SECURITY;

-- Fila operada somente pelo backend (papel investfacil_app); nenhum endpoint
-- de leitura expõe a outbox. Não há DELETE concedido.
CREATE POLICY s24_email_outbox_service ON investfacil.email_outbox
    FOR ALL TO investfacil_app
    USING (true)
    WITH CHECK (true);

CREATE POLICY s24_migration_all ON investfacil.email_outbox
    FOR ALL TO investfacil_migrate
    USING (true)
    WITH CHECK (true);
