# Fina — agente financeiro do Invest Fácil

## O que existe

A Fina é a assistente financeira conversacional do Invest Fácil. A aba `/app/fina`
é dedicada exclusivamente à conversa: não há painel de métricas, cards de jornada
nem seleção de frequência de análise.

- **Conversa persistente** com histórico, título automático, criação, troca e
  exclusão de conversas.
- **Contexto financeiro** agregado por usuário: onboarding, metas/aportes,
  Paper Trading, aprendizagem e análises recentes.
- **Análises autônomas** diárias, semanais e mensais, calculadas no backend desde
  a entrada da pessoa na plataforma. O usuário não escolhe quando elas rodam.
- **Notificações in-app/push** geradas a partir dessas análises, com deduplicação
  e limite de envio.
- **Fallback determinístico** quando não há modelo configurado: a Fina continua
  respondendo com dados reais, em linguagem natural, sem inventar números.
- **Modelo OpenAI-compatible opcional** para conversa generativa.

## Arquitetura

```
fina/
  FinaContextService         → monta o contexto limitado (sem e-mail/token)
  FinaAnalysisService        → métricas e padrões determinísticos
  FinaInsightPeriod          → cadência DAILY / WEEKLY / MONTHLY
  FinaInsightService         → persiste análises, deduplica e enfileira push
  FinaInsightScheduler       → executa as cadências sozinho
  FinaChatService            → conversa, histórico, escopo e fallback/LLM
  FinaScopeGuard             → bloqueia off-topic/jailbreak óbvio
  FinaPromptBuilder          → system prompt + contexto JSON
  OpenAiCompatibleFinaClient → endpoint OpenAI-compatible opcional
  FinaFallbackResponder      → conversa determinística e contextual
  FinaService / Controller   → API autenticada
```

A IA nunca calcula métricas. Ela recebe um JSON pequeno e interpreta. As métricas
são calculadas no backend.

## Interface

`/app/fina` é um chat em tela cheia:

- sidebar de conversas no desktop e drawer no mobile;
- histórico por conversa, com criação e exclusão;
- mensagens do usuário e da Fina com avatar, horário e cópia de resposta;
- indicador de digitação, sugestões contextuais e composer com Enter para enviar;
- layout sem cards de jornada, insights ou preferências.

A aba mobile “Fina” usa a mesma API e o mesmo modelo de conversa.

## Cadências autônomas

O scheduler roda todos os dias às 09:30 (America/Sao_Paulo) e decide sozinho:

| Cadência | Quando roda | Idade mínima | Push |
|---|---|---|---|
| Diária | todo dia, se houve movimentação no dia | 1 dia | não |
| Semanal | segundas-feiras | 7 dias | sim |
| Mensal | dia 1º | 30 dias | sim |

As janelas consideram os dados desde a entrada na plataforma. As análises
eventuais (consistência, pausa nos aportes, concentração, compras após alta,
vendas após queda, lacuna de aprendizagem e projeção de meta) usam deduplicação
mensal/trimestral para não repetir a mesma leitura.

Não existe campo de frequência no contrato da API nem na interface. As
preferências restantes são apenas `proactiveInsights` e `pushEnabled`.

## Endpoints

Todos exigem autenticação e isolam pelo `CurrentUser`.

- `GET /api/v1/fina/status`
- `GET /api/v1/fina/overview` (compatibilidade; a UI não usa)
- `GET /api/v1/fina/conversations`
- `GET /api/v1/fina/conversations/{id}`
- `DELETE /api/v1/fina/conversations/{id}`
- `POST /api/v1/fina/chat`
- `GET /api/v1/fina/insights`
- `POST /api/v1/fina/insights/refresh`
- `POST /api/v1/fina/insights/{id}/read`
- `POST /api/v1/fina/insights/read-all`
- `POST /api/v1/fina/insights/{id}/dismiss`
- `GET /api/v1/fina/preferences`
- `PUT /api/v1/fina/preferences`

## Dados e RLS

Migration `V20__fina_agent.sql` cria:

- `fina_conversations`
- `fina_messages`
- `fina_insights`
- `fina_preferences`

Todas têm RLS/FORCE RLS e policy de dono por `investfacil.current_user_id()`.
Não há exposição via PostgREST. A fila `push_deliveries` aceita `FINA_INSIGHT`.

## IA

Configure no backend (nunca no frontend):

```
FINA_ENABLED=true
FINA_OPENAI_API_KEY=...
FINA_OPENAI_BASE_URL=https://api.openai.com/v1
FINA_OPENAI_MODEL=gpt-4o-mini
FINA_TEMPERATURE=0.7
FINA_MAX_TOKENS=800
FINA_MAX_HISTORY_MESSAGES=16
FINA_MAX_INSIGHTS_PER_WEEK=4
```

Sem `FINA_OPENAI_API_KEY`, o `FinaFallbackResponder` responde com os mesmos
dados reais e um estilo conversacional (sem menus de bot). Com a chave, o
`OpenAiCompatibleFinaClient` usa o modelo e o system prompt conversacional.

## Segurança

- Escopo bloqueado no backend (`FinaScopeGuard`) e reforçado no system prompt.
- Contexto limitado; sem e-mail, senha, tokens ou dados de terceiros.
- Conversas e insights sempre consultados por `user_id`.
- Rate limit em `/api/v1/fina/chat`.
- Push usa a fila existente, com dedupe, preferências e limite semanal.

## Limitações conhecidas

- O onboarding atual **não coleta perfil de risco declarado**. A Fina não inventa
  esse campo; usa situação financeira, conhecimento, metas e comportamento observado.
- A análise de “compra após alta” usa o preço da operação anterior do mesmo ativo
  na simulação, não uma série histórica de mercado. Isso está explícito na evidência.
- O push só é entregue se o usuário tiver dispositivo registrado e push configurado.
- Sem chave de LLM, a conversa é determinística: contextual e natural, mas não
  generativa.
- Não há execução de ordens reais, custódia, Open Finance ou recomendação individual.

## Testes

- `FinaScopeGuardTest` — escopo, off-topic e jailbreak.
- `FinaAnalysisServiceTest` — análises sustentadas, resumos por cadência e ausência de dados.
- `FinaFallbackResponderTest` — respostas com números reais e admissão de dados insuficientes.
- `FinaInsightSchedulerTest` — cadência e idade mínima da conta.
- `FinaIntegrationTest` — contexto, chat, escopo, isolamento, leitura e preferências.
- `OpenApiSnapshotIntegrationTest` — contrato exposto.
