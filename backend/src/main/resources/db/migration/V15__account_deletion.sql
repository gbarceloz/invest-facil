-- ============================================================================
-- V15 - Ciclo de vida da conta e anonimização (LGPD)
--
-- O usuário não é removido fisicamente: o histórico de aprendizagem/XP fica
-- pseudonimizado para preservar integridade e métricas agregadas. Dados
-- pessoais e financeiros editáveis são apagados ou substituídos por valores
-- neutros. Tokens e dispositivos são revogados.
-- ============================================================================

ALTER TABLE investfacil.users
    ADD COLUMN IF NOT EXISTS deletion_requested_at timestamptz;

ALTER TABLE investfacil.users
    ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS users_deleted_at_idx
    ON investfacil.users (deleted_at)
    WHERE deleted_at IS NOT NULL;

-- A guarda V6 impede troca de e-mail no fluxo normal. A transição para
-- anonimização é a única exceção: exige deleted_at novo e e-mail anônimo.
CREATE OR REPLACE FUNCTION investfacil.s24_users_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF investfacil.is_trusted_db_role() THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF coalesce(NEW.role, '') <> 'USER' THEN
            RAISE EXCEPTION 'users.role só pode ser USER no fluxo de runtime'
                USING ERRCODE = '42501';
        END IF;
        IF NOT investfacil.is_seed()
           AND lower(NEW.email) <> lower(coalesce(investfacil.auth_email(), '')) THEN
            RAISE EXCEPTION 'users.email não corresponde ao e-mail do cadastro'
                USING ERRCODE = '42501';
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.id <> OLD.id THEN
            RAISE EXCEPTION 'users.id é imutável' USING ERRCODE = '42501';
        END IF;
        IF coalesce(NEW.role, '') <> coalesce(OLD.role, '') THEN
            RAISE EXCEPTION 'users.role só pode ser alterado pela migração'
                USING ERRCODE = '42501';
        END IF;
        IF lower(NEW.email) <> lower(OLD.email)
           AND NOT (
               OLD.deleted_at IS NULL
               AND NEW.deleted_at IS NOT NULL
               AND NEW.email LIKE 'deleted+%@anon.invalid'
           ) THEN
            RAISE EXCEPTION 'users.email não pode ser alterado neste fluxo'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

