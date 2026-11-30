# M13 — Motor de aprendizagem e analytics

**Data:** 30/11/2026
**Status:** regras determinísticas, sem IA generativa.

## Histórico

`learning_events` registra eventos pseudônimos por usuário:

- `LESSON_STARTED`, `LESSON_COMPLETED`;
- `VIDEO_STARTED`, `VIDEO_PROGRESS` (percentual);
- `QUIZ_STARTED`, `QUIZ_SUBMITTED`, `QUIZ_PASSED`;
- `LAB_STARTED`, `LAB_COMPLETED`;
- `ONBOARDING_STARTED`, `ONBOARDING_COMPLETED`.

O servidor define `user_id`; o cliente não envia identidade. Eventos de
conclusão usam `idempotency_key` e são append-only. Metadados livres não são
aceitos do cliente; apenas tipo, ids e valor percentual limitado.

`practice_completions` guarda a conclusão única de cada exercício. O XP é
idempotente por `(user, lesson, reason=PRACTICE:<slug>)`.

## Domínio de conceitos

Cada questão de quiz aponta para um `concept_key` (fallback: slug da aula).
Ao responder, `user_concept_stats` acumula tentativas, acertos, último resultado
e recência.

Fórmula transparente:

```
accuracy = acertos / tentativas
confidence = 0.6 + 0.4 * min(1, tentativas / 3)
mastery = round(accuracy * confidence)
se a última resposta foi errada: mastery = min(mastery, 60)
```

Estados:

- `MASTERED`: 3+ tentativas e mastery >= 80;
- `LEARNING`: mastery >= 50;
- `NEEDS_REVIEW`: tentativas > 0 e mastery < 50;
- `NOT_STARTED`: sem tentativas.

Um único acerto não classifica o aluno como especialista. A fórmula é
determinística e testável; não há IA atribuindo notas.

## Recomendações

`GET /api/v1/learning/dashboard` retorna:

- `nextActivity` com tipo, motivo e destino;
- `nextLesson`;
- até 4 revisões ordenadas por prioridade/domínio;
- conceitos com percentual e estado;
- prática recomendada;
- progresso por módulo;
- histórico recente;
- resumo de domínio.

Prioridade:

1. conceito urgente (mastery < 50) → revisão;
2. próxima aula incompleta;
3. exercício de aula concluída ainda não feito;
4. revisão de manutenção.

O usuário pode adiar uma recomendação por 7 dias:
`POST /api/v1/learning/recommendations/{key}/snooze`.
As recomendações não usam técnicas manipulativas nem optimizam tempo de tela.

## Analytics agregado

`GET /api/v1/admin/analytics/overview` (ADMIN) mostra:

- total de alunos e ativos por evento nos últimos 7 dias;
- funil onboarding → aula → quiz;
- aulas, quizzes e práticas concluídas;
- eventos dos últimos 30 dias.

Não são coletados nos eventos: senha, token, respostas financeiras detalhadas,
conteúdo de reflexão, CPF ou dado bancário. O painel é web e restrito a ADMIN.
Usuários anteriores à M13 podem não aparecer no início do funil.

## Limitações

- tempo de vídeo é posição do player, não tempo comprovado de atenção;
- domínio é indicativo educacional, não certificação;
- recência é exibida, mas a fórmula atual não aplica decaimento por tempo;
- não há analytics de terceiros nem rastreamento entre apps/sites.
