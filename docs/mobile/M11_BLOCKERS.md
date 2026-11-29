# M11 — dependências externas e bloqueios

Atualizado em 29/11/2026.

## 1. Google Sign-In nativo — BLOCKED

O website usa Google Identity Services com um client ID web. O backend já expõe
`POST /api/v1/auth/google` e valida o ID token.

Para o Android falta:

- client ID OAuth do tipo **Android** vinculado a
  `br.com.investfacil.app` + SHA-1 da chave de assinatura;
- client ID **web** para o fluxo `expo-auth-session` (se usado);
- consent screen e origens autorizadas no Google Cloud.

Sem essas credenciais o botão não pode ser testado. A matriz marca o item como
**BLOQUEADO POR DEPENDÊNCIA EXTERNA**. Nenhum segredo deve ser colocado em
`EXPO_PUBLIC_*` além do client ID público.

## 2. Push remoto — BLOCKED

Continua dependente de:

- `eas login` / projeto EAS;
- `google-services.json`;
- service account FCM apenas no Render;
- `FCM_PROJECT_ID` e `FCM_SERVICE_ACCOUNT_JSON`.

Runbook: `docs/runbooks/m10-push.md`.

## 3. Vídeo privado / Supabase — BLOCKED (não bloqueia o público)

O catálogo público do Módulo 01 já reproduz no Android via
`video_assets.external_url`. Para mídia privada faltam:

- `supabase login` na conta proprietária;
- service role apenas no backend;
- bucket privado e importação idempotente.

Runbook: `docs/runbooks/m10-private-video.md`.

## 4. Aparelho físico — BLOCKED

`adb devices` não enumera hardware. A validação de UI/vídeo/paper trading foi
feita no AVD `InvestFacil_Android` (Android 17, x86_64). Não declarar teste em
hardware real.

## 5. Play Store — PENDING

AAB 0.9.0 pode ser gerado, mas conta de desenvolvedor, listing, Data Safety,
classificação e revisão jurídica continuam pendentes. Nada será publicado sem
autorização.
