-- ============================================================================
-- V13 - Foto de perfil enviada pelo usuario
--
-- A imagem fica no PostgreSQL (bytea) porque o runtime nao depende de storage
-- externo para avatares. O limite e 2 MB; o cliente redimensiona para 512x512
-- antes do upload, mas o servidor valida tipo, tamanho e dimensoes novamente.
--
-- A leitura e publica (a URL e versionada por avatar_updated_at), enquanto
-- escrita e exclusao continuam restritas ao dono via RLS.
-- ============================================================================

CREATE TABLE investfacil.user_avatars (
    user_id      uuid PRIMARY KEY REFERENCES investfacil.users (id) ON DELETE CASCADE,
    content_type varchar(50) NOT NULL
                 CONSTRAINT ck_user_avatars_type
                 CHECK (content_type IN ('image/jpeg', 'image/png')),
    data         bytea NOT NULL,
    updated_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_user_avatars_size
        CHECK (octet_length(data) > 0 AND octet_length(data) <= 2097152)
);

ALTER TABLE investfacil.users
    ADD COLUMN IF NOT EXISTS avatar_updated_at timestamptz;

GRANT SELECT, INSERT, UPDATE, DELETE ON investfacil.user_avatars TO investfacil_app;

ALTER TABLE investfacil.user_avatars ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.user_avatars FORCE ROW LEVEL SECURITY;

-- Leitura publica: a imagem e servida por URL versionada sem autenticacao.
CREATE POLICY s24_avatar_select ON investfacil.user_avatars
    FOR SELECT TO investfacil_app
    USING (true);

CREATE POLICY s24_avatar_insert ON investfacil.user_avatars
    FOR INSERT TO investfacil_app
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_avatar_update ON investfacil.user_avatars
    FOR UPDATE TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY s24_avatar_delete ON investfacil.user_avatars
    FOR DELETE TO investfacil_app
    USING (user_id = investfacil.current_user_id());

CREATE POLICY s24_migration_all ON investfacil.user_avatars
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
