# Evidências M06 — fechamento das pendências reais

**Data:** 28/11/2026
**Worktree principal:** `C:\Users\gabri\.local\share\opencode\worktree\8c6beb\lucky-otter`
**Backend de produção:** `https://invest-facil.onrender.com`
**Frontend oficial:** `https://invest-facil-beige.vercel.app`
**AVD:** `InvestFacil_Android` (Android 16, x86_64)

## 1. Resultado

| Pendência | Resultado | Evidência |
|---|---|---|
| Celular físico | BLOCKED | `adb devices` só mostra `emulator-5554`; nenhum Android no PnP USB; scrcpy aberto apenas no AVD |
| App Links | PASS | `assetlinks.json` 200; `pm get-app-links` = `verified`; links `/comecar`, aula e quiz abriram o app |
| Render | PASS | deploy concluído; health UP; OpenAPI 50 paths com `/auth/mobile/*` e 4 rotas `/notifications/*`; login/refresh/reuso/device validados |
| Firebase/EAS | BLOCKED | sem conta Firebase/EAS autenticada, `google-services.json` ou projeto EAS; backend Expo habilitado, entrega real não testada |
| Supabase Storage | BLOCKED | sem login Supabase/service role; produção sem `video_assets` |
| Conta de teste | PASS | conta demo criada; onboarding, dashboard, aula e gate de quiz validados; sessões revogadas |

## 2. Celular físico

- `adb kill-server`, `adb start-server` e `adb devices -l` executados novamente.
- Apenas `emulator-5554` apareceu.
- PnP USB do Windows lista somente teclado, mouse, microfone e hubs; não há
  dispositivo Android, ADB ou MTP, nem dispositivo USB com erro de driver.
- `adb mdns services` não encontrou depuração sem fio.
- `scrcpy 5.0.1` está instalado e foi aberto para o AVD; não há aparelho físico
  para espelhar.
- Ação pendente do usuário: trocar cabo/porta por um cabo de dados, selecionar
  “Transferência de arquivos” e aceitar a chave RSA de depuração USB.

## 3. App Links

- Projeto Vercel identificado pelo domínio `invest-facil-beige.vercel.app` e pelo
  status `Vercel` no commit de `main`.
- `frontend/public/.well-known/assetlinks.json` publicado via commit
  `7068e64` em `main`.
- URL de produção: **HTTP 200**, `application/json`, sem autenticação e sem
  redirecionamento.
- Pacote: `br.com.investfacil.app`.
- Fingerprint: `80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`.
- APK final tem `autoVerify`, host oficial e pathPrefixes incluindo `/comecar`.
- `adb shell pm verify-app-links --re-verify br.com.investfacil.app` e
  `pm get-app-links` → `invest-facil-beige.vercel.app: verified`.
- Links testados no app autenticado:
  - `/comecar` abriu o onboarding;
  - `/app/aprender/aula/o-que-e-dinheiro` abriu a aula;
  - `/app/aprender/quiz/o-que-e-dinheiro` abriu o gate “Assista ao vídeo primeiro.”

## 4. Backend/Render

- Código local comparado com `origin/main`: onboarding, fichas, streak, vídeo e
  Google já existiam; foram adicionados somente os endpoints mobile, push e a
  migration V14.
- Migration de push renumerada de V8 para **V14**, sem renomear nenhuma migration
  já aplicada.
- Testes Maven locais: **85/85**, incluindo `MobileAuthFlowIntegrationTest`
  (login mobile, refresh rotativo, reuso rejeitado) e
  `NotificationFlowIntegrationTest` (dispositivo, preferências, deduplicação,
  revogação e ausência de token na resposta).
- Commit `6e5426c` publicado em `main` e `feat/mvp-completo`; em seguida o
  `main` recebeu `d942c17` (fix de operationId/contrato OpenAPI) e o Render
  publicou o conjunto.
- **Deploy concluído.** Health de produção **UP**; OpenAPI passou de 43 para
  **50 paths**, com `/api/v1/auth/mobile/login|refresh|mfa/verify` e 4 rotas
  `/api/v1/notifications/*`.
- Validação real em produção:
  - `POST /auth/mobile/login` → **200**, access + refresh no corpo;
  - `POST /auth/mobile/refresh` → **200** e token rotacionado;
  - reuso do refresh antigo → **401**;
  - `GET /notifications/preferences` → **200**;
  - `POST /notifications/devices` → **201**, resposta sem o token;
  - `POST /notifications/test` → **200** (enfileirado; entrega real depende de
    dispositivo com token válido);
  - `DELETE /notifications/devices/{id}` → **204**;
  - `DELETE /auth/sessions` → **204**.
- O teste de push não prova entrega: usou token FCM fictício, sem dispositivo
  Android registrado. A entrega real continua pendente de Firebase/EAS e do
  celular físico.

## 5. Firebase/EAS

- `eas whoami`: **Not logged in**.
- `firebase login:list`: **No authorized accounts**.
- Não há `google-services.json`, `eas.json`, `EAS_PROJECT_ID`, `FCM_PROJECT_ID`
  ou service account local. O dashboard Firebase abriu na tela de login Google.
- A UI de notificações do app já trata a ausência de credenciais sem simular
  entrega. O backend está com Expo habilitado; FCM depende de
  `FCM_PROJECT_ID`/service account e do `google-services.json` no APK.
- **Ação única:** autenticar Firebase/EAS, criar/reutilizar o projeto Android,
  baixar `google-services.json`, definir `FCM_PROJECT_ID` e
  `FCM_SERVICE_ACCOUNT_JSON` no Render e `EAS_PROJECT_ID` no app.

## 6. Supabase Storage

- Service role key e token do Supabase CLI não estão disponíveis.
- Produção não tem registros de vídeo (`/content/lessons/{slug}/video` → 404).
- O bucket público `module01-videos` não deve ser convertido em privado sem
  análise, pois pode ser usado pelo website/projeto de vídeo.
- Nenhuma permissão ou bucket foi alterado.
- **Ação única:** autenticar no Supabase, criar/usar bucket privado separado,
  configurar `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_VIDEO_BUCKET` no
  Render e registrar os vídeos; a service role nunca vai para o app.

## 7. Conta de teste

- Conta demo temporária criada em produção, sem dados pessoais.
- Login legado, onboarding, dashboard com saúde financeira, aula e gate de quiz
  validados no AVD.
- A conta não possui endpoint de exclusão; as sessões foram revogadas
  (`DELETE /auth/sessions` → 204), mas a remoção definitiva exige acesso
  administrativo/DB.
- Em M07 a conta demo foi usada para validar a exclusão LGPD e ficou
  anonimizada (`deleted+…@anon.invalid`), sem dados pessoais.

## 8. Screenshots

- `onboarding-1.png`
- `dashboard-m05.png`
- `dashboard-health-m05.png`
- `aula-m05.png`
- `quiz-gate-m05.png`
- `final-login-producao.png`

## 9. Ações humanas restantes

1. **Celular físico:** trocar cabo/porta por cabo de dados, selecionar
   “Transferência de arquivos” e aceitar a chave RSA; depois rodar
   `adb devices -l`, abrir `scrcpy` e instalar o APK ARM64.
2. **Firebase/EAS:** autenticar `firebase login`/`eas login`, reutilizar ou
   criar o projeto Android, baixar `google-services.json`, configurar
   `google-services.json` no `mobile/`, `EAS_PROJECT_ID` no app e
   `FCM_PROJECT_ID`/`FCM_SERVICE_ACCOUNT_JSON` no Render; então testar push
   real no aparelho.
3. **Supabase:** autenticar `supabase login`, criar bucket privado separado
   (sem alterar o público), configurar `SUPABASE_URL`/`SUPABASE_SERVICE_KEY` no
   Render e registrar os vídeos; validar URL assinada/expiração/renovação.
4. **Conta demo:** remover via admin/DB se desejado; não há endpoint público de
   exclusão. As sessões já foram revogadas.
5. **Vídeo do quiz:** publicar um vídeo real em uma aula para validar
   vídeo assistido → fichas → quiz aprovado → conclusão no aparelho.

