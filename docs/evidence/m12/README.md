# Evidências M12 — beta fechado e RC 1.0.0

**Data:** 29/11/2026
**Base:** `origin/main` `3a820e5` (worktree M12)
**App:** Invest Fácil 1.0.0 RC / versionCode 10

## 1. AAB 0.9.0 — integridade e manifesto

| Item | Valor |
|---|---|
| Arquivo | `mobile/artifacts/investfacil-m11-release.aab` |
| Tamanho | 42.078.398 bytes |
| SHA-256 | `5EA14C56ECEF92B1640E3BE9A3A28B4EAC595653C3750B1A3BC322B3D0E8F5DE` |
| Package | `br.com.investfacil.app` |
| versionName / Code | `0.9.0` / `9` |
| minSdk | 24 |
| targetSdk | **36** |
| ABIs | arm64-v8a, x86_64 |
| Assinatura | CN=Invest Facil; SHA-256 `80:F0:AE:C5:...:FA:55` |

Manifesto do AAB (bundletool): targetSdk 36 confirmado, não inferido.

Permissões da 0.9.0: INTERNET, ACCESS_NETWORK_STATE, POST_NOTIFICATIONS,
VIBRATE, RECEIVE_BOOT_COMPLETED, USE_BIOMETRIC, USE_FINGERPRINT, CAMERA,
RECORD_AUDIO e permissões de badge de launchers.

## 2. Exclusão de conta via web

- Rota publicada: `https://invest-facil-beige.vercel.app/excluir-conta`.
- Sem sessão: mostra login obrigatório e canal alternativo por e-mail; não
  revela se um e-mail existe.
- Com sessão: exige senha + digitar `EXCLUIR`; reutiliza
  `DELETE /api/v1/users/me`.
- Teste real com conta descartável:
  - cadastro e login no website;
  - exclusão pela página;
  - confirmação “Solicitação concluída”;
  - login após exclusão → **404**;
  - nenhum dado da conta de teste permaneceu acessível.
- Conta de teste: `m12.delete.*@example.com` (descartável, removida).

## 3. Play Console e declarações

- Play Console: **BLOCKED** — sem sessão autenticada; redireciona para o site
  institucional. Não foi possível confirmar tipo de conta, data, tracks,
  assinatura ou política.
- Google Cloud: **BLOCKED** — tela de login; sem client IDs OAuth.
- EAS: `eas whoami` → **Not logged in**.
- Firebase CLI: não instalado; `google-services.json` ausente.
- Financial Features: análise em `docs/beta/M12_FINANCIAL_FEATURES.md`;
  recomendação **Other** (educação/simulação fictícia), não submetida.
- Data Safety: matriz em `docs/beta/M12_DATA_SAFETY.md`; não submetida.
- Listing: `docs/beta/M12_LISTING.md`; não publicado.
- Beta kit: `docs/beta/M12_BETA_KIT.md`; track não criado.
- Testadores: nenhum inscrito; não simulado.

## 4. RC 1.0.0

- `versionName=1.0.0`, `versionCode=10`.
- targetSdk 36, minSdk 24.
- CAMERA e RECORD_AUDIO bloqueadas no manifesto final.
- Build, hashes e testes: preencher após o build final.
- AAB não enviado à Play Store.

## 5. Pendências externas

1. Login no Play Console (conta real, sem pedir senha no chat).
2. Google Cloud OAuth client IDs/consent.
3. EAS/Firebase + service account no Render.
4. Testadores reais e 14 dias, se a conta exigir.
5. Hardware físico (ADB sem dispositivo).
6. Aprovação explícita para publicar.
