-- ============================================================================
-- V18 - Seed do catálogo público de vídeos (M11)
--
-- O catálogo público é registrado no startup pelo backend, sem service role no
-- cliente. A política de seed é separada da política de admin para que uploads
-- privados continuem exigindo ADMIN.
-- ============================================================================

CREATE POLICY s24_video_seed_insert ON investfacil.video_assets
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_seed());

CREATE POLICY s24_video_seed_update ON investfacil.video_assets
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_seed()) WITH CHECK (investfacil.is_seed());
