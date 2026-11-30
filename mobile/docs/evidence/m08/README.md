# Evidências M08 — metas, dashboard e beta

**Data:** 29/11/2026
**Backend:** `https://invest-facil.onrender.com`
**Frontend:** `https://invest-facil-beige.vercel.app`

## 1. Metas financeiras — PASS

Implementação completa do primeiro bloco:

- tabelas `financial_goals` e `financial_goal_entries` (migration **V16**);
- RLS por usuário e grants mínimos;
- CRUD de metas: criar, listar, detalhar, editar, excluir;
- aportes e retiradas com histórico;
- cálculo de valor atual, restante e percentual;
- status ativo/pausado/concluído;
- conclusão automática ao atingir o alvo;
- projeção explícita baseada na média líquida de aportes, sem rendimento;
- resumo agregado para dashboard;
- categorias: reserva, poupança, compra, estudos, viagem, dívidas, investimentos e personalizada.

Endpoints:

- `GET/POST /api/v1/goals`
- `GET/PATCH/DELETE /api/v1/goals/{id}`
- `GET/POST /api/v1/goals/{id}/entries`
- `GET /api/v1/goals/summary`

### Validação em produção

Conta temporária criada e removida ao final:

- criação de meta R$ 1.000 com inicial R$ 100;
- aporte de R$ 400 → atual **R$ 500**, progresso **50%**;
- resumo agregado **R$ 500**;
- histórico retornou 1 entrada;
- exclusão da meta → **204**;
- exclusão da conta → **204**.

OpenAPI de produção passou a **54 paths** com `/api/v1/goals`.

## 2. Website — PASS

- Nova página `/app/metas` publicada na Vercel (**200**).
- Navegação lateral com “Metas financeiras”.
- Formulário de criação/edição, categorias, prioridade, prazo, aportes/retiradas, pausa, histórico e exclusão.
- Card de metas no dashboard com progresso real e link.
- Build Next.js e **43/43 testes** passaram.

## 3. Mobile — PASS

- Tela `src/app/metas.tsx` com resumo, criação/edição, aportes/retiradas, pausa e exclusão.
- Acesso pelo Perfil e pelo card do dashboard.
- Dados sincronizados com o website pela mesma API.
- Validado no AVD: meta criada pela API apareceu no app com **50%**, R$ 500 de R$ 1.000.
- Screenshot: `goals-m08.png`.
- TypeScript e **36/36 testes** passaram.

## 4. Dashboard — PASS (primeiro bloco)

- Website: card de metas com valor atual, alvo, concluídas e progresso.
- Mobile: card de saúde já existente recebeu botão “Acompanhar metas”; dashboard continua com saúde, XP, nível, streak e próxima missão.
- Dados derivados do backend; nenhuma estimativa financeira foi apresentada como valor real.

## 5. Artefatos Android 0.6.0

| Artefato | Tamanho | SHA-256 |
|---|---:|---|
| `mobile/artifacts/investfacil-m08-arm64-release.apk` | 34.473.549 B | `204B402845C826F7625601B89FD21B20B26C4F9E4BC0B568FD5F7143488B3B9F` |
| `mobile/artifacts/investfacil-m08-universal-release.apk` | 59.005.190 B | `9F762B32B3B9E8B52A33CDBE9C6583596570EA5914F4EAD6CEF17DF4AEC20078` |
| `mobile/artifacts/investfacil-m08-release.aab` | 41.603.093 B | `C07A690FDE81797FFD856174CBBD876A8BFB49D117EBDE1C04EFF8F827C796A5` |

- versionName `0.6.0`, versionCode 6.
- Assinatura de upload e `zipalign -P 16` verificados.
- App Links mantidos `verified`.

## 6. Testes

- Backend Maven: **93/93** (inclui `FinancialGoalIntegrationTest`).
- Mobile: **36/36**, TypeScript sem erros.
- Frontend: **43/43**, Next.js build ok.
- Produção: criação, aporte, resumo, histórico, exclusão e limpeza de conta.

## 7. Ainda bloqueado / não concluído

- **Celular físico:** não enumerado no ADB; AVD usado.
- **Firebase/EAS:** sem autenticação/projeto; push real não entregue.
- **Supabase/vídeo:** sem service role/bucket privado; endpoint de vídeo 404 nas aulas testadas.
- **Simuladores avançados:** juros compostos e inflação existentes; renda fixa, comparador CDI/Selic/Tesouro, paper trading e aportes recorrentes dedicados ainda não implementados.
- **Observabilidade/performance:** melhorias incrementais pendentes; sem APM pago.
- **Beta fechado:** AAB 0.6.0 pronto, mas listing/Data Safety/classificação/teste físico ainda não concluídos.
- **Sincronização contínua:** metas já servem de primeiro caso website ↔ mobile; processo formal em `mobile/docs/WEB_MOBILE_SYNC.md` (a criar no próximo ciclo).
