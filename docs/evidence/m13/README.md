# Evidências M13 — Learning Experience 2.0

**Data:** 30/11/2026
**Base:** `origin/main` `0c8d468` + M13
**Versão mobile:** 1.1.0 (versionCode 11)

## 1. Plataforma e conteúdo

- Migration `V19__learning_platform.sql` aplicada em PostgreSQL 17 de teste e em
  produção (Render/Supabase); health UP após o deploy.
- `GET /api/v1/content/modules/orcamento-e-organizacao` em produção:
  **3 unidades, 9 aulas**.
- `GET /api/v1/content/lessons/organizar-financas`:
  `contentType=TEXT`, 3 objetivos, 2 fontes, 1 exercício, quiz disponível.
- Fluxo editorial validado: transição inválida retorna 409; DRAFT→IN_REVIEW→
  APPROVED→PUBLISHED funciona com ADMIN; usuário comum recebe 403.
- Cache de conteúdo invalidado no seed e em alterações editoriais.

## 2. Jornada real em produção

Conta descartável criada via API, usada e excluída ao final:

1. aula textual abriu com `requiresVideo=false`;
2. quiz respondido 3/3 (100%) → `lessonCompleted=true`, **+80 XP**;
3. dashboard retornou próxima aula, 3 conceitos e 3 recomendações de reforço;
4. prática `retrato-financeiro` concluída → **+20 XP** e idempotência;
5. orçamento: R$ 3.000 − R$ 1.800 = **R$ 1.200**, classificação `HEALTHY`;
6. reserva: R$ 2.000 × 3 = **R$ 6.000**, lacuna R$ 4.500, 25%;
7. práticas de juros, renda fixa e paper trading concluídas via API:
   **+20 XP cada**;
8. exclusão da conta concluída.

## 3. AVD (Android 17, x86_64)

- APK universal instalado: `versionName=1.1.0`, `versionCode=11`,
  `minSdk=24`, `targetSdk=36`.
- Deep link `investfacil://aula/organizar-financas` abriu a aula textual.
- Aula exibiu aviso de leitura, objetivos, conteúdo real, fontes e prática.
- Dashboard exibiu o card “Aprendizagem” com próxima atividade e domínio.
- Aula 5 `montar-orcamento` → “Abrir laboratório” → orçamento calculado
  (R$ 600 de sobra) → “Concluir atividade” registrou **+20 XP**.
- Capturas em `docs/evidence/m13/screens/`.

## 4. Artefatos

| Item | Valor |
|---|---|
| AAB | `mobile/artifacts/investfacil-m13-release.aab` |
| AAB bytes | 42.088.341 |
| AAB SHA-256 | `666F06F00D5B16EEB540928ED0383A9B2024F17D6B714258E7543C9799B34AC1` |
| Universal APK | `mobile/artifacts/investfacil-m13-universal-release.apk` |
| Universal bytes | 59.291.029 |
| Universal SHA-256 | `63D0751230DF2849544DB19E72551CE6ACD3469FD8CAC49AA7B8DAD05BD5DB08` |
| Versão | 1.1.0 / 11 |
| targetSdk / minSdk | 36 / 24 |
| Assinatura | CN=Invest Facil; SHA-256 `80:F0:AE:...:FA:55` |
| zipalign -P 16 | Verificação successful |
| ABIs | arm64-v8a, x86_64 |

O AAB **não** foi enviado à Play Store.

## 5. Testes

- Backend: **116/116** (`mvn test`) contra PostgreSQL/Testcontainers.
- Frontend: **48/48** + `npm run build`.
- E2E Playwright: **12/12** (após ajuste de heading duplicado).
- Mobile: **38/38** + `npx tsc --noEmit`.
- Contrato frontend/OpenAPI: 69 paths, 35 DTOs mapeados, PASS.
- CI `main`: **success** (run `46425737358`) após o ajuste de E2E.
- Hardware físico: não testado (ADB lista apenas `emulator-5554`).

## 6. Status por camada

| Camada | Status |
|---|---|
| Implementado | catálogo, Módulo 02, quiz explicado, domínio, recomendações, labs, analytics, admin |
| Testado localmente | backend, frontend, mobile, Playwright |
| Testado em AVD | aula textual, dashboard, laboratório e conclusão de prática |
| Publicado em produção | backend Render, website Vercel; migração aplicada |
| Validado por usuários externos | **não** |
