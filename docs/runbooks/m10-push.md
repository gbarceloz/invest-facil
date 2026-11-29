# Runbook — push remoto real (M10)

Objetivo: comprovar entrega real de notificação no Android, não apenas HTTP
200 do backend. A infraestrutura existente (`/api/v1/notifications/*`,
`PushScheduler`, Expo/FCM sender e tabela `push_deliveries`) deve ser
reutilizada; não criar segundo sistema.

## Estado de partida (29/11/2026)

- Backend de notificações publicado e endpoints existentes.
- `PUSH_ENABLED=true`, `PUSH_EXPO_ENABLED=true`, mas:
  - sem sessão `eas-cli`/`firebase-tools`;
  - sem `google-services.json`;
  - sem `FCM_PROJECT_ID`/`FCM_SERVICE_ACCOUNT_JSON` no Render;
  - nenhuma notificação real recebida em aparelho/AVD.
- Chamar `/api/v1/notifications/test` apenas enfileira; não é prova de entrega.

## Pré-requisitos (ação do responsável)

1. `eas login` na conta Expo do projeto.
2. `eas init` para vincular o projeto e gerar `projectId` em `app.json`.
3. `firebase login` e selecionar/criar o projeto Firebase do app
   `br.com.investfacil.app`.
4. Baixar `google-services.json` para `mobile/google-services.json`
   (não commitar; já está no `.gitignore` se configurado).
5. Criar service account do Firebase com permissão de envio FCM.
6. Configurar **somente no Render** (Environment):
   - `FCM_PROJECT_ID`
   - `FCM_SERVICE_ACCOUNT_JSON` (JSON em uma linha)
   - `PUSH_ENABLED=true`
   - `PUSH_EXPO_ENABLED=true` (ou `false` se for usar apenas FCM direto)

Nunca colar service account, token ou chave no chat/Git/logs.

## Build com Google Services

1. `mobile/app.json` precisa de:
   ```json
   "android": {
     "package": "br.com.investfacil.app",
     "googleServicesFile": "./google-services.json"
   },
   "plugins": ["expo-notifications"]
   }
   ```
2. `eas build --profile preview --platform android` ou build local com
   `npx expo prebuild` + Gradle.
3. Instalar o APK no AVD com Google Play Services ou no aparelho físico.

## Prova de entrega (ordem obrigatória)

1. Login com conta descartável.
2. Registrar token: `POST /api/v1/notifications/devices`.
3. Conferir preferências: `GET /api/v1/notifications/preferences`.
4. Disparar `POST /api/v1/notifications/test`.
5. Observar no banco `push_deliveries`:
   - `PENDING` → `SENDING` → `SENT`/`FAILED`;
   - `provider_message_id` preenchido;
   - tentativas e erro do provedor quando falhar.
6. Observar a notificação no Android (bandeja e foreground).
7. Tocar na notificação e validar o deep link para a tela correta.
8. Revogar o dispositivo e repetir o envio: deve falhar/ser ignorado.

## Critérios de aceite

- [ ] `google-services.json` presente apenas no build/ambiente;
- [ ] token registrado e atualizado;
- [ ] provedor aceitou (`SENT` + message id);
- [ ] Android recebeu;
- [ ] deep link abriu a tela correta;
- [ ] revogação impede novos envios;
- [ ] nenhum secret em Git, app, logs ou resposta HTTP.

## Diagnóstico rápido

- `PUSH_ENABLED=false` → nada é enviado.
- Sem `FCM_*` e com `PUSH_EXPO_ENABLED=true` → usa Expo, que exige projeto
  EAS e token Expo válido.
- `google-services.json` ausente → o app não obtém token FCM.
- AVD sem Google Play Services → não valida push real; usar imagem com Play Store.
