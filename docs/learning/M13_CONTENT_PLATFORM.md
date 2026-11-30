# M13 — Plataforma de conteúdo escalável

**Data:** 30/11/2026
**Migration:** `V19__learning_platform.sql`
**Fonte de verdade:** PostgreSQL + API Spring Boot. Website e Android não mantêm
listas independentes de aulas.

## Estrutura

```
categoria
└── módulo
    └── unidade (opcional)
        └── aula
            ├── vídeo (video_assets/external_url)
            ├── conteúdo markdown
            ├── objetivos, conceitos, pré-requisitos
            ├── fontes/materiais (lesson_resources)
            ├── exercícios práticos (lesson_exercises)
            └── quiz (quiz_questions)
```

A unidade é opcional para preservar o Módulo 01 existente. O Módulo 02 usa
três unidades.

## Campos editoriais da aula

`lessons` ganhou, de forma aditiva:

- `unit_id`, `description`, `content_type` (`VIDEO`, `TEXT`, `PRACTICE`);
- `level` (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`);
- `objectives`, `prerequisites`, `concepts` (jsonb);
- `content_status` (`DRAFT`, `IN_REVIEW`, `APPROVED`, `PUBLISHED`, `ARCHIVED`);
- `version`, `thumbnail_url`, `transcript_md`;
- `published_at`, `reviewed_at`.

`published` continua existindo para compatibilidade e é sincronizado por
trigger com `content_status`. IDs, progresso, quizzes e XP existentes não são
recriados.

## Fontes e exercícios

- `lesson_resources`: instituição, título, URL, data de acesso, data de revisão
  e conceitos.
- `lesson_exercises`: `REFLECTION`, `BUDGET_LAB`, `RESERVE_LAB`,
  `FIXED_INCOME_LAB`, `PAPER_TRADING_LAB`, com `config` jsonb.
- `quiz_questions`: `concept_key`, `explanation` e `difficulty`; as alternativas
  podem carregar explicação individual no jsonb `options`.

## Fluxo editorial

`PATCH /api/v1/admin/content/lessons/{id}`

Transições permitidas:

```
DRAFT → IN_REVIEW → APPROVED → PUBLISHED
  ↑         ↓           ↓           ↓
  └──── ARCHIVED ←──────┴───────────┘
```

Publicar valida:

- título, descrição, conteúdo e duração;
- ao menos um objetivo e um conceito;
- ao menos uma fonte/material;
- data de revisão;
- vídeo publicado quando `content_type=VIDEO`;
- perguntas com 2+ alternativas e explicação.

A API é restrita a `ADMIN` por `/api/v1/admin/**`; não há autenticação
administrativa separada. O painel web é `/app/admin/conteudo`.

## Catálogo público e cache

- `GET /api/v1/content/categories`
- `GET /api/v1/content/modules/{slug}`
- `GET /api/v1/content/lessons/{slug}`
- `GET /api/v1/content/search?q=`

As respostas incluem unidades, metadados, fontes, exercícios, `hasVideo`,
`hasQuiz` e `contentType`. O backend usa cache em memória (`content`) e o
invalida no seed e em toda alteração editorial. O app Android consome os mesmos
endpoints; não há revisão de vídeo hardcoded no mobile.

## Como adicionar um módulo

1. criar um arquivo `backend/src/main/resources/seed/moduleXX.json` no formato
   `{ categorySlug, categoryName, categoryDescription, categoryOrder, module }`;
2. incluir unidades e aulas com objetivos, fontes, exercícios e quiz;
3. rodar backend/mobile/frontend e validar o painel editorial;
4. publicar apenas após revisão e com vídeo real quando aplicável.

O seed é idempotente por slug e nunca apaga conteúdo existente.
