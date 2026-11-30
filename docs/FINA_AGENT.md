# Fina — agente financeiro do Invest Fácil

## O que existe

A Fina deixou de ser apenas o avatar do onboarding e passou a ter uma camada real de agente:

- **Contexto financeiro** agregado por usuário a partir de metas/aportes, Paper Trading, onboarding e aprendizagem.
- **Motor de insights determinístico** (sem IA inventando métricas) com deduplicação, frequência e evidência.
- **Notificações in-app** persistidas; push opcional pela fila existente.
- **Chat persistente** com histórico, conversas, contexto e restrição de escopo no backend.
- **Interface web** em `/app/fina` e **aba mobile** “Fina”.
- **Fallback determinístico** quando não há chave de IA configurada: a Fina continua respondendo com os dados reais, sem inventar.

## Arquitetura

```
fina/
  FinaContextService       → monta contexto limitado (sem e-mail/token)
  FinaAnalysisService      → métricas e padrões determinísticos
  FinaInsightService       → persiste insights, deduplica e enfileira push
  FinaChatService          → conversa, histórico, escopo e fallback/LLM
  FinaScopeGuard           → bloqueia off-topic/jailbreak óbvio
  FinaPromptBuilder        → system prompt + contexto JSON
  OpenAiCompatibleFinaClient → endpoint OpenAI-compatible opcional
  FinaService / Controller → API autenticada
  FinaInsightScheduler     → geração proativa diária/semanal
```

A IA nunca calcula métricas. Ela recebe um JSON pequeno e interpreta. As métricas são calculadas no backend.

## Endpoints

Todos exigem autenticação e isolam pelo `CurrentUser`.

- `GET /api/v1/fina/status`
- `GET /api/v1/fina/overview`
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

Todas têm RLS/FORCE RLS e policy de dono por `investfacil.current_user_id()`. Não há exposição via PostgREST. A fila `push_deliveries` passou a aceitar `FINA_INSIGHT`.

## Insights implementados

- Consistência de aportes (3+ aportes em 2+ meses nos últimos 90 dias).
- Interrupção de aportes (45+ dias sem aporte).
- Concentração na carteira simulada (maior posição ≥ 60%).
- Diversificação (4+ posições e maior ≤ 40%).
- Compras após valorização (proxy: preço da compra ≥ operação anterior do mesmo ativo + 2%).
- Vendas após queda (proxy: preço da venda ≤ operação anterior − 2%).
- Lacuna de aprendizagem (opera na simulação e concluiu poucas aulas).
- Meta adiantada/atrasada pela projeção de aportes.

**Importante:** o “comportamento” é correlação descritiva, não diagnóstico psicológico. A UI e os textos usam “os dados sugerem”.

## IA

Configure no backend (nunca no frontend):

```
FINA_ENABLED=true
FINA_OPENAI_API_KEY=...
FINA_OPENAI_BASE_URL=https://api.openai.com/v1
FINA_OPENAI_MODEL=gpt-4o-mini
FINA_MAX_INSIGHTS_PER_WEEK=2
```

Sem `FINA_OPENAI_API_KEY`, o `FinaFallbackResponder` responde com os mesmos dados reais. O fallback é o modo usado nos testes de integração.

## Segurança

- Escopo bloqueado no backend (`FinaScopeGuard`) e reforçado no system prompt.
- Contexto limitado; sem e-mail, senha, tokens ou dados de terceiros.
- Conversas e insights sempre consultados por `user_id`.
- Rate limit em `/api/v1/fina/chat`.
- Push usa a fila existente, com dedupe, preferências e limite semanal.

## Limitações conhecidas

- O onboarding atual **não coleta perfil de risco declarado**. A Fina não inventa esse campo; usa situação financeira, conhecimento, metas e comportamento observado.
- A análise de “compra após alta” usa o preço da operação anterior do mesmo ativo na simulação, não uma série histórica de mercado. Isso está explícito na evidência do insight.
- O push só é entregue se o usuário tiver dispositivo registrado e push configurado no servidor.
- Não há execução de ordens reais, custódia, Open Finance ou recomendação individual.

## Testes

- `FinaScopeGuardTest` — escopo, off-topic e jailbreak.
- `FinaAnalysisServiceTest` — insights sustentados e ausência de dados.
- `FinaFallbackResponderTest` — respostas com números reais e admissão de dados insuficientes.
- `FinaIntegrationTest` — contexto, chat, escopo, isolamento entre usuários, leitura de insight e preferências.
- Suíte backend completa: 125 testes.
- Frontend: 48 testes, `tsc` e `next build`.
- Mobile: `tsc`.
