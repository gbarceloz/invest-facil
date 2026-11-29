# Evidências M10 — paper trading, renda fixa revisada e 0.8.0

**Data:** 29/11/2026
**Backend:** `https://invest-facil.onrender.com`
**Frontend:** `https://invest-facil-beige.vercel.app`

## 1. Renda fixa — revisão de precisão

Implementado:

- prazo efetivo em dias corridos (365,25/12 por mês; datas explícitas quando
  informadas);
- IR regressivo por aporte, com o prazo de cada aporte até o resgate;
- faixas por dias: até 180 (22,5%), 181–360 (20%), 361–720 (17,5%),
  acima de 720 (15%);
- IOF regressivo sobre o rendimento em resgates com menos de 30 dias;
- poupança com regra própria (0,5% a.m. + TR acima de 8,5% de Selic;
  70% da Selic + TR caso contrário);
- CDI/Selic identificados como índices de referência, não produtos;
- Tesouro Selic e prefixado com aviso de custódia/marcação a mercado;
- série mensal, premissas, faixas de tributos e tratamento por produto.

Testes: **10/10** em `FixedIncomeServiceTest` (faixas 180/181/360/361/720/721,
IOF, aportes, renda negativa, datas inválidas, arredondamento).

Mudança documentada: a M09 usava a contagem de meses (12 meses → 20% de IR).
Com dias corridos, 12 meses = 365 dias caem em 361–720 → **17,5%**. O resultado
publicado muda de R$ 1.086 para R$ 1.089 no cenário CDB de R$ 1.000, 12% a.a.
e custos de R$ 10.

## 2. Paper trading — PASS local

Backend:

- migration aditiva V17 (`paper_portfolios`, `paper_positions`, `paper_orders`);
- RLS por usuário, FK para `users`, índices e constraint de idempotência;
- `GET/POST /api/v1/paper/portfolios`, `GET /{id}`, `POST /{id}/orders`,
  `POST /{id}/reset`;
- compra/venda com preço de referência, fonte, timestamp, custos e saldo;
- preço médio, realizado e não realizado, patrimônio e rentabilidade;
- ledger imutável (sem update/delete de ordens), idempotência única por
  carteira e lock pessimista na carteira;
- bloqueio de operação quando a cotação não está `FRESH`;
- série de evolução reconstruída pelos preços registrados nas operações
  (premissa explícita, não é série histórica de mercado);
- reset zera posições e preserva o histórico.

Testes totais: **backend 108/108**, mobile **36/36**, frontend **44/44**.
Integração: compra 0,1 BTC, venda parcial 0,05, venda total, duplicidade 409,
venda acima da posição 400, saldo insuficiente 400 e isolamento entre
usuários 404.

Website: `/app/paper` com resumo, gráfico, posições, ordens, formulário,
reset confirmado, avisos de cotação e educação integrada.

Mobile: `/paper` com o mesmo contrato, seleção de ativos, formulário,
histórico, reset com confirmação e estados vazios.

## 3. Observabilidade

- métricas Micrometer `investfacil.http.server.requests` por rota/status;
- `/actuator/health` e grupos liveness/readiness;
- `/actuator/metrics` protegido por `X-Ops-Token` (`OPS_TOKEN`); sem token
  configurado responde 404;
- nenhum corpo, query string, token ou dado financeiro é registrado nas
  métricas.

## 4. Vídeo privado e push — preparados, ainda BLOCKED

- runbook `docs/runbooks/m10-private-video.md`;
- script idempotente `scripts/media/import-private-videos.ps1` + manifesto;
- runbook `docs/runbooks/m10-push.md`;
- `mobile/eas.json` preparado; `scripts/push/check-push-readiness.ps1`.
- Sem Supabase/EAS/Firebase autenticados, nenhum PASS de entrega real.

## 5. Produção e AVD — PASS

Deploy: commit `1ac019e` em `main`; backend reimplantado no Render e website
na Vercel.

Produção validada com contas descartáveis (removidas ao final):

- OpenAPI: **59 paths**; `/api/v1/paper/portfolios` presente.
- `/app/paper` no website: **HTTP 200**.
- paper trading sem token: **401**.
- cotação BTC FRESH via **MERCADO_BITCOIN** (fallback BRL), R$ 335.393,00.
- carteira R$ 10.000 → compra 0,01 BTC com custo R$ 1 → saldo R$ 6.645,07.
- venda parcial 0,005 BTC com custo R$ 1 → saldo R$ 8.321,04,
  realizado **-R$ 1,00** (custos), posição 0,005.
- idempotência duplicada: **409**.
- venda acima da posição: **400**.
- acesso de outro usuário à carteira: **404**.
- reset: saldo **R$ 10.000,00**, posições 0, histórico de 2 ordens preservado.
- CDI 100% / 12 meses / 12% a.a.: bruto **R$ 1.120,00**, IR 0,
  prazo **365 dias**, convenção 30,4375 dias/mês.
- CDB com aportes mensais: bruto R$ 2.384,65; IR **R$ 34,30** (18,58%
  efetivo, 3 faixas); líquido **R$ 2.340,35**.
- CDB resgate em 10 dias: IOF **R$ 2,05** (65,92% do rendimento).
- `/actuator/health` e `/actuator/health/readiness`: **200**.
- `/actuator/metrics` sem `OPS_TOKEN`: **404** (protegido por padrão).

AVD `InvestFacil_Android` (Android 17, x86_64), APK universal 0.8.0:

- login, onboarding e dashboard funcionando;
- Perfil → Paper trading abre a tela nativa;
- carteira criada, compra de 0,001 BTC e venda de 0,0005 executadas com
  preço/fonte/timestamp visíveis;
- posição, resultado não realizado, histórico e evolução renderizados;
- capturas em `screens/`.
- App Link HTTPS `/app/aprender/aula/o-que-e-dinheiro` abriu a aula correta
  no app (vídeo ainda em preparação por falta do ativo privado).

**Ressalva:** o AVD não substitui aparelho físico. Push real continua sem
prova. O APK 0.8.0 final já inclui o rótulo de fonte corrigido, as fontes
embutidas e a correção de abertura a frio; foi reinstalado e revalidado no AVD.

## 6. Artefatos 0.8.0

| Artefato | Tamanho | SHA-256 |
|---|---:|---|
| `investfacil-m10-arm64-release.apk` | 34.475.441 B | `78280A95612FA950BE3C9B2EE51380464FCE747508AE3216D887D245D9A1ECD8` |
| `investfacil-m10-universal-release.apk` | 59.007.082 B | `8654282840C3BBADA738F113EA156E1C52452DF8913CC54D6A8136FFD63364C7` |
| `investfacil-m10-release.aab` | 41.603.931 B | `0EA447B233A7C698DCD67B042DB37F781BDC30818C20C229456276FB6EBC079A` |

- `versionName=0.8.0`, `versionCode=8`, pacote `br.com.investfacil.app`.
- `zipalign -P 16` e assinatura de upload verificados no APK e no AAB.
- Fontes Plus Jakarta embutidas nativamente; nome do app corrigido para
  `Invest Fácil`.
- AVD: abertura a frio, dashboard, Perfil → Paper trading, compra, venda,
  posição, histórico e fonte `MERCADO_BITCOIN` validados.



## 7. Correção de abertura a frio (AVD)

Foi reproduzido um bug real: com sessão válida, abrir o app após morte de
processo caía em `+not-found`. Causa: o layout raiz retornava `null` até
carregar fontes/sessão, então o Expo Router resolvia a URL inicial antes de o
navegador montar. Correção:

- o `Stack` passa a ser montado imediatamente (splash cobre o carregamento);
- as fontes Plus Jakarta são embutidas nativamente via plugin `expo-font`,
  eliminando o atraso de carregamento e o layout truncado na primeira pintura;
- `unstable_settings.initialRouteName = "(tabs)"` ancora a pilha;
- `+not-found` redireciona usuários autenticados para as abas como fallback.

Validado no AVD: abertura a frio entra no dashboard, navegação por abas e
Perfil → Paper trading funcionam. Também foi corrigido o nome corrompido do app
em `app.json` (`Invest Fácil`).

