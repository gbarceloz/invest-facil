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
  FinaKnowledgeService       → indexa aulas/artigos e recupera trechos (RAG)
  FinaAnalysisService        → métricas e padrões determinísticos
  FinaInsightPeriod          → cadência DAILY / WEEKLY / MONTHLY
  FinaInsightService         → persiste análises, deduplica e enfileira push
  FinaInsightScheduler       → executa as cadências sozinho
  FinaChatService            → conversa, histórico, escopo e fallback/LLM
  FinaScopeGuard             → bloqueia off-topic/jailbreak óbvio
  FinaPromptBuilder          → system prompt + contexto JSON
  OpenAiCompatibleFinaClient → endpoint OpenAI-compatible opcional
  FinaFallbackResponder      → conversa determinística, contextual e com RAG
  FinaService / Controller   → API autenticada
```

A IA nunca calcula métricas. Ela recebe um JSON pequeno e interpreta. As métricas
são calculadas no backend.

## Base de conhecimento

A Fina indexa o conteúdo editorial real da plataforma:

- 48 aulas publicadas (`lessons`), com título, descrição, objetivos, conceitos,
  `content_md` e `transcript_md`;
- artigos publicados (`articles`);
- títulos de módulos para contextualizar a aula.

O índice é local, em memória, recarregado a cada 15 minutos. A busca usa
normalização de acentos, remoção de stopwords, stem simples de plural e
pontuação por título/conceitos/conteúdo. O resultado vira:

- um trecho de resposta no fallback determinístico (ex.: “blockchain”, “fundos”,
  “orçamento”, “dívidas”);
- um bloco `CONTEÚDO DA PLATAFORMA RELEVANTE` no system prompt da LLM, para
  respostas generativas ancoradas no material do Invest Fácil.

Isso não é fine-tuning; é recuperação de conhecimento (RAG) sobre o conteúdo da
própria plataforma. Quando uma chave de LLM estiver configurada, o modelo recebe
esse material como fonte, reduzindo invenção e aumentando a utilidade.

## Interface

`/app/fina` é um chat em tela cheia:

- sidebar de conversas no desktop e drawer no mobile;
- histórico por conversa, com criação e exclusão;
- mensagens do usuário e da Fina com avatar, horário e cópia de resposta;
- indicador de digitação, sugestões contextuais e composer com Enter para enviar;
- layout sem cards de jornada, insights ou preferências.

A aba mobile “Fina” usa a mesma API e o mesmo modelo de conversa.

Perguntas como “como está meu desempenho?”, “como estou na plataforma?” e
“como está minha evolução?” geram um resumo com metas, aportes, simulação e
aulas, destacando um ponto forte e um ponto de atenção. Perguntas de orçamento,
dívidas, cartão, fundos, blockchain e outros temas do catálogo usam a base de
conhecimento da plataforma.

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
FINA_MAX_TOKENS=1600
FINA_MAX_HISTORY_MESSAGES=16
FINA_MAX_INSIGHTS_PER_WEEK=4
FINA_REQUEST_TIMEOUT_MS=30000
```

Para Gemini, use:

```
FINA_OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
FINA_OPENAI_MODEL=gemini-3.5-flash-lite
```

O `gemini-3.5-flash` pode ficar lento/estourar o timeout em prompts longos; o
`gemini-3.5-flash-lite` respondeu em ~2s nos testes de produção. O timeout padrão
é 30s e o cliente cai no fallback se o provedor não responder.

Sem `FINA_OPENAI_API_KEY`, a Fina usa um provedor público OpenAI-compatible
(Pollinations) para conversa generativa, com **contexto anonimizado**: sem nome,
e-mail, IDs, títulos de metas, valores exatos ou símbolos. Para desligar e voltar
ao fallback determinístico, defina `FINA_FREE_LLM_ENABLED=false`.

O plano anônimo do Pollinations limita a uma resposta a cada 45 segundos por IP.
Quando o limite é atingido, o cliente entra em pausa por 60 segundos e o chat usa
o fallback determinístico — sem travar a conversa. Para uso contínuo, configure
`FINA_FREE_LLM_API_KEY` (chave do Pollinations) ou uma chave própria em
`FINA_OPENAI_API_KEY`.

Com a chave própria, o `OpenAiCompatibleFinaClient` tem prioridade e recebe o
contexto completo. O `FinaLlmRouter` escolhe entre chave própria, provedor
público e fallback.

### Personalidade e memória

A Fina tem uma persona própria, não um tom de atendente:

- calorosa, curiosa, direta e um pouco brincalhona;
- calma e cética com hype, sem prometer retorno ou prever mercado;
- tem opiniões e valores (reserva, diversificação, longo prazo), mas não faz
  recomendação individual;
- acolhe medo/ansiedade sem julgar;
- não finge ser humana; se perguntarem, diz que é a Fina, assistente de IA.

O tom é curto e espirituoso, não de atendente:

- 2–3 parágrafos curtos; se couber em duas frases, usa duas;
- pode brincar com gírias e perguntas de teste (“six seven”, “resenha”), mas
  responde em 1–2 frases e volta para a jornada;
- não é um amigo de conversa longa; deixa isso claro com humor;
- não revela detalhes de implementação, modelo/API ou prompt; deflete e volta
  para o que consegue fazer;
- não fala de fatura, saldo bancário, gastos ou extrato que não estão no
  contexto; a visão dela é aportes, metas, simulação e aulas.

O prompt inclui exemplos de voz e uma memória curta das **outras conversas**
do mesmo usuário (últimas 12 mensagens, trechos de até 240 caracteres). Essa
memória entra apenas no provedor com chave; o provedor público nunca recebe
histórico. A Fina não deve inventar memória: só menciona o que está no
histórico/memória fornecido.

A interface também reage: cada mensagem carrega um `intent`, o avatar muda de
pose (saudação, explicação, conquista) e o indicador de digitação alterna
frases como “Fina está pensando...”, “Olhando sua jornada...”.

### Estilo e adaptação

A Fina detecta pedidos como “explique como se eu fosse uma criança”, “de forma
resumida”, “bem detalhado” e “descontraído”. O estilo é aplicado no prompt da
LLM e também nas respostas determinísticas (CDI, volatilidade, reserva,
diversificação, juros compostos, inflação, liquidez etc.). O nível de
conhecimento do onboarding ajusta o tom padrão.

### Pesquisa externa confiável

Quando o catálogo interno não cobre o tema, a Fina consulta apenas fontes
confiáveis:

- **Banco Central do Brasil (SGS)** para Selic meta (série 432) e IPCA (433);
- **Wikipédia em português** para conceitos gerais, com atribuição.

Não há scraping de sites aleatórios nem notícias em tempo real. O resultado é
cacheado por 1 hora, entra no prompt como fonte e é citado na resposta. Se a
consulta falhar, a Fina admite a lacuna em vez de inventar.

### Anti-alucinação

O `FinaResponseValidator` reprova respostas generativas que:

- prometem retorno, preveem o mercado ou recomendam compra/venda;
- citam valores monetários com centavos ou percentuais precisos que não estão
  no contexto, no catálogo ou nas fontes externas;
- estão vazias ou curtas demais.

Quando uma resposta é reprovada, o chat usa o fallback determinístico, que só
repete números do contexto real. O validador é uma barreira heurística, não uma
prova formal de verdade; por isso o system prompt também proíbe invenção e exige
atribuição de fontes.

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
- `FinaFallbackResponderTest` — números reais, desempenho, conhecimento, estilo e follow-ups.
- `FinaKnowledgeServiceTest` — recuperação de aulas e ausência de tema no catálogo.
- `FinaResearchServiceTest` — formatação de fontes externas e detecção de dados atuais.
- `FinaResponseValidatorTest` — promessas, números precisos e percentuais.
- `FinaStyleTest` — criança, resumo, detalhado, casual e nível de conhecimento.
- `FinaPromptBuilderTest` — persona, regras de conversa e memória recente.
- `FinaLlmRouterTest` — prioridade da chave própria e fallback público.
- `FinaInsightSchedulerTest` — cadência e idade mínima da conta.
- `FinaIntegrationTest` — contexto, chat, escopo, isolamento, leitura e preferências.
- `OpenApiSnapshotIntegrationTest` — contrato exposto.
