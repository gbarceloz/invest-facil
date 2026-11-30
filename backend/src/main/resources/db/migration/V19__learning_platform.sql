-- ============================================================================
-- V19 - Plataforma de conteudo M13
--
-- Evolucao aditiva:
--   * unidades dentro de modulos;
--   * metadados editoriais e versionamento de aulas;
--   * fontes/materiais e exercicios praticos por aula;
--   * explicacoes de quiz e conceitos;
--   * historico de aprendizagem, dominio por conceito e recomendacoes;
--   * analytics agregado a partir de eventos pseudonimizados.
--
-- Nenhuma tabela existente e recriada. `published` continua sendo a coluna
-- consultada pelo codigo legado e e sincronizada por trigger com
-- `content_status`, preservando progresso e chaves estrangeiras.
-- ============================================================================

CREATE TABLE investfacil.units (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id     uuid NOT NULL REFERENCES investfacil.modules (id),
    slug          varchar(80)  NOT NULL,
    title         varchar(150) NOT NULL,
    description   varchar(500),
    display_order int          NOT NULL DEFAULT 0,
    published     boolean      NOT NULL DEFAULT false,
    created_at    timestamptz  NOT NULL DEFAULT now(),
    updated_at    timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ux_units_module_slug UNIQUE (module_id, slug)
);
CREATE INDEX ix_units_module ON investfacil.units (module_id, display_order);

ALTER TABLE investfacil.lessons
    ADD COLUMN unit_id        uuid REFERENCES investfacil.units (id),
    ADD COLUMN description    varchar(500),
    ADD COLUMN content_type   varchar(16) NOT NULL DEFAULT 'VIDEO'
        CONSTRAINT ck_lessons_content_type
        CHECK (content_type IN ('VIDEO', 'TEXT', 'PRACTICE')),
    ADD COLUMN level          varchar(16) NOT NULL DEFAULT 'BEGINNER'
        CONSTRAINT ck_lessons_level
        CHECK (level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
    ADD COLUMN objectives     jsonb       NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN prerequisites  jsonb       NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN concepts       jsonb       NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN content_status varchar(16) NOT NULL DEFAULT 'PUBLISHED'
        CONSTRAINT ck_lessons_content_status
        CHECK (content_status IN ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED')),
    ADD COLUMN version        int         NOT NULL DEFAULT 1,
    ADD COLUMN thumbnail_url  varchar(500),
    ADD COLUMN transcript_md  text,
    ADD COLUMN published_at   timestamptz,
    ADD COLUMN reviewed_at    timestamptz;

CREATE INDEX ix_lessons_unit ON investfacil.lessons (unit_id, display_order);

-- Conteudo existente nasce publicado e com um conceito estavel por aula.
UPDATE investfacil.lessons
   SET content_status = 'PUBLISHED',
       published_at = COALESCE(updated_at, now()),
       concepts = jsonb_build_array(slug),
       reviewed_at = COALESCE(updated_at, now())
 WHERE content_status = 'PUBLISHED';

CREATE OR REPLACE FUNCTION investfacil.sync_lesson_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, investfacil
AS $$
BEGIN
    NEW.published := (NEW.content_status = 'PUBLISHED');
    IF NEW.published AND NEW.published_at IS NULL THEN
        NEW.published_at := now();
    ELSIF NOT NEW.published THEN
        NEW.published_at := NULL;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_lessons_publication
    BEFORE INSERT OR UPDATE OF content_status, published ON investfacil.lessons
    FOR EACH ROW EXECUTE FUNCTION investfacil.sync_lesson_publication();

CREATE TABLE investfacil.lesson_resources (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id     uuid NOT NULL REFERENCES investfacil.lessons (id),
    kind          varchar(16)  NOT NULL DEFAULT 'REFERENCE'
        CONSTRAINT ck_lesson_resources_kind CHECK (kind IN ('REFERENCE', 'MATERIAL')),
    title         varchar(200) NOT NULL,
    institution   varchar(160),
    url           varchar(500) NOT NULL,
    accessed_at   date,
    reviewed_at   date,
    concepts      jsonb NOT NULL DEFAULT '[]'::jsonb,
    display_order int   NOT NULL DEFAULT 0,
    created_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_lesson_resources_title UNIQUE (lesson_id, title)
);
CREATE INDEX ix_lesson_resources_lesson ON investfacil.lesson_resources (lesson_id, display_order);

CREATE TABLE investfacil.lesson_exercises (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id     uuid NOT NULL REFERENCES investfacil.lessons (id),
    slug          varchar(80)  NOT NULL,
    title         varchar(150) NOT NULL,
    description   varchar(500),
    kind          varchar(24)  NOT NULL
        CONSTRAINT ck_lesson_exercises_kind
        CHECK (kind IN ('REFLECTION', 'BUDGET_LAB', 'RESERVE_LAB',
                        'FIXED_INCOME_LAB', 'PAPER_TRADING_LAB')),
    config        jsonb        NOT NULL DEFAULT '{}'::jsonb,
    passing_score int          NOT NULL DEFAULT 1
        CONSTRAINT ck_lesson_exercises_score CHECK (passing_score >= 0),
    display_order int          NOT NULL DEFAULT 0,
    published     boolean      NOT NULL DEFAULT true,
    created_at    timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ux_lesson_exercises_slug UNIQUE (lesson_id, slug)
);
CREATE INDEX ix_lesson_exercises_lesson ON investfacil.lesson_exercises (lesson_id, display_order);

ALTER TABLE investfacil.quiz_questions
    ADD COLUMN concept_key varchar(80),
    ADD COLUMN explanation text,
    ADD COLUMN difficulty  varchar(8) NOT NULL DEFAULT 'MEDIUM'
        CONSTRAINT ck_quiz_difficulty
        CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD'));

UPDATE investfacil.quiz_questions q
   SET concept_key = l.slug
  FROM investfacil.lessons l
 WHERE l.id = q.lesson_id
   AND q.concept_key IS NULL;

CREATE INDEX ix_quiz_questions_concept ON investfacil.quiz_questions (concept_key);

CREATE TABLE investfacil.user_concept_stats (
    user_id      uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    concept_key  varchar(80) NOT NULL,
    attempts     int NOT NULL DEFAULT 0 CONSTRAINT ck_concept_attempts CHECK (attempts >= 0),
    correct      int NOT NULL DEFAULT 0 CONSTRAINT ck_concept_correct CHECK (correct >= 0),
    last_correct boolean,
    last_seen    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, concept_key)
);

CREATE TABLE investfacil.practice_completions (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    lesson_id    uuid NOT NULL REFERENCES investfacil.lessons (id),
    exercise_id  uuid NOT NULL REFERENCES investfacil.lesson_exercises (id),
    result       varchar(16) NOT NULL DEFAULT 'COMPLETED'
        CONSTRAINT ck_practice_result CHECK (result IN ('COMPLETED', 'NEEDS_REVIEW')),
    completed_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_practice_once UNIQUE (user_id, exercise_id)
);
CREATE INDEX ix_practice_user ON investfacil.practice_completions (user_id, completed_at DESC);

CREATE TABLE investfacil.learning_events (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    event_type      varchar(40) NOT NULL,
    lesson_id       uuid REFERENCES investfacil.lessons (id),
    exercise_id     uuid REFERENCES investfacil.lesson_exercises (id),
    concept_key     varchar(80),
    numeric_value   int,
    metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
    occurred_at     timestamptz NOT NULL DEFAULT now(),
    idempotency_key varchar(120)
);
CREATE INDEX ix_learning_events_user ON investfacil.learning_events (user_id, occurred_at DESC);
CREATE INDEX ix_learning_events_type ON investfacil.learning_events (event_type, occurred_at DESC);
CREATE UNIQUE INDEX ux_learning_events_idempotency
    ON investfacil.learning_events (user_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

-- XP de atividade prática é idempotente por aula + exercício (reason PRACTICE:<slug>).
CREATE UNIQUE INDEX ux_xp_once_per_practice
    ON investfacil.xp_ledger (user_id, lesson_id, reason)
    WHERE lesson_id IS NOT NULL AND reason LIKE 'PRACTICE:%';

CREATE TABLE investfacil.recommendation_dismissals (
    user_id            uuid NOT NULL REFERENCES investfacil.users (id) ON DELETE CASCADE,
    recommendation_key varchar(120) NOT NULL,
    snoozed_until      timestamptz NOT NULL,
    created_at         timestamptz NOT NULL DEFAULT now(),
    updated_at         timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, recommendation_key)
);

-- O guard exige que todas as tabelas de aplicacao pertençam ao papel de migracao.
ALTER TABLE investfacil.units OWNER TO investfacil_migrate;
ALTER TABLE investfacil.lesson_resources OWNER TO investfacil_migrate;
ALTER TABLE investfacil.lesson_exercises OWNER TO investfacil_migrate;
ALTER TABLE investfacil.user_concept_stats OWNER TO investfacil_migrate;
ALTER TABLE investfacil.practice_completions OWNER TO investfacil_migrate;
ALTER TABLE investfacil.learning_events OWNER TO investfacil_migrate;
ALTER TABLE investfacil.recommendation_dismissals OWNER TO investfacil_migrate;

-- ----------------------------------------------------------------------------
-- RLS, privilegios e policies das novas tabelas
-- ----------------------------------------------------------------------------
ALTER TABLE investfacil.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.units FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.lesson_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.lesson_resources FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.lesson_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.lesson_exercises FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.user_concept_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.user_concept_stats FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.practice_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.practice_completions FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.learning_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.learning_events FORCE ROW LEVEL SECURITY;
ALTER TABLE investfacil.recommendation_dismissals ENABLE ROW LEVEL SECURITY;
ALTER TABLE investfacil.recommendation_dismissals FORCE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON investfacil.units TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.lesson_resources TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.lesson_exercises TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.user_concept_stats TO investfacil_app;
GRANT SELECT, INSERT ON investfacil.practice_completions TO investfacil_app;
GRANT SELECT, INSERT ON investfacil.learning_events TO investfacil_app;
GRANT SELECT, INSERT, UPDATE ON investfacil.recommendation_dismissals TO investfacil_app;

CREATE POLICY u19_units_select ON investfacil.units
    FOR SELECT TO investfacil_app
    USING (published OR investfacil.is_seed() OR investfacil.is_admin());
CREATE POLICY u19_units_seed_insert ON investfacil.units
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_seed());
CREATE POLICY u19_units_seed_update ON investfacil.units
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_seed()) WITH CHECK (investfacil.is_seed());
CREATE POLICY u19_units_admin_insert ON investfacil.units
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_admin());
CREATE POLICY u19_units_admin_update ON investfacil.units
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_admin()) WITH CHECK (investfacil.is_admin());

CREATE POLICY u19_resources_select ON investfacil.lesson_resources
    FOR SELECT TO investfacil_app
    USING (investfacil.is_seed() OR investfacil.is_admin() OR EXISTS (
        SELECT 1 FROM investfacil.lessons l
         WHERE l.id = lesson_id AND l.published));
CREATE POLICY u19_resources_seed_insert ON investfacil.lesson_resources
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_seed());
CREATE POLICY u19_resources_seed_update ON investfacil.lesson_resources
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_seed()) WITH CHECK (investfacil.is_seed());
CREATE POLICY u19_resources_admin_insert ON investfacil.lesson_resources
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_admin());
CREATE POLICY u19_resources_admin_update ON investfacil.lesson_resources
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_admin()) WITH CHECK (investfacil.is_admin());

CREATE POLICY u19_exercises_select ON investfacil.lesson_exercises
    FOR SELECT TO investfacil_app
    USING (investfacil.is_seed() OR investfacil.is_admin() OR (published AND EXISTS (
        SELECT 1 FROM investfacil.lessons l
         WHERE l.id = lesson_id AND l.published)));
CREATE POLICY u19_exercises_seed_insert ON investfacil.lesson_exercises
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_seed());
CREATE POLICY u19_exercises_seed_update ON investfacil.lesson_exercises
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_seed()) WITH CHECK (investfacil.is_seed());
CREATE POLICY u19_exercises_admin_insert ON investfacil.lesson_exercises
    FOR INSERT TO investfacil_app WITH CHECK (investfacil.is_admin());
CREATE POLICY u19_exercises_admin_update ON investfacil.lesson_exercises
    FOR UPDATE TO investfacil_app
    USING (investfacil.is_admin()) WITH CHECK (investfacil.is_admin());

CREATE POLICY u19_concept_stats_select ON investfacil.user_concept_stats
    FOR SELECT TO investfacil_app
    USING (user_id = investfacil.current_user_id());
CREATE POLICY u19_concept_stats_insert ON investfacil.user_concept_stats
    FOR INSERT TO investfacil_app
    WITH CHECK (user_id = investfacil.current_user_id());
CREATE POLICY u19_concept_stats_update ON investfacil.user_concept_stats
    FOR UPDATE TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY u19_practice_select ON investfacil.practice_completions
    FOR SELECT TO investfacil_app
    USING (user_id = investfacil.current_user_id() OR investfacil.is_admin());
CREATE POLICY u19_practice_insert ON investfacil.practice_completions
    FOR INSERT TO investfacil_app
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY u19_events_select ON investfacil.learning_events
    FOR SELECT TO investfacil_app
    USING (user_id = investfacil.current_user_id() OR investfacil.is_admin());
CREATE POLICY u19_events_insert ON investfacil.learning_events
    FOR INSERT TO investfacil_app
    WITH CHECK (user_id = investfacil.current_user_id());

CREATE POLICY u19_dismissals_select ON investfacil.recommendation_dismissals
    FOR SELECT TO investfacil_app
    USING (user_id = investfacil.current_user_id());
CREATE POLICY u19_dismissals_insert ON investfacil.recommendation_dismissals
    FOR INSERT TO investfacil_app
    WITH CHECK (user_id = investfacil.current_user_id());
CREATE POLICY u19_dismissals_update ON investfacil.recommendation_dismissals
    FOR UPDATE TO investfacil_app
    USING (user_id = investfacil.current_user_id())
    WITH CHECK (user_id = investfacil.current_user_id());

-- Migracoes tambem precisam operar sob FORCE RLS quando nao usam superuser.
CREATE POLICY u19_migrate_all ON investfacil.units
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY u19_migrate_all ON investfacil.lesson_resources
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY u19_migrate_all ON investfacil.lesson_exercises
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY u19_migrate_all ON investfacil.user_concept_stats
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY u19_migrate_all ON investfacil.practice_completions
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY u19_migrate_all ON investfacil.learning_events
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
CREATE POLICY u19_migrate_all ON investfacil.recommendation_dismissals
    FOR ALL TO investfacil_migrate USING (true) WITH CHECK (true);
