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
  - cadastro, login e `GET /users/me` retornando o e-mail;
  - exclusão pela página;
  - confirmação “Solicitação concluída”;
  - **token de acesso anterior → 401** após a exclusão;
  - login após exclusão → **404**;
  - `DELETE` retorna 204 e nenhum dado da conta permaneceu acessível.
- Conta de teste: `m12.delete.*` e `m12.revoke.*` (descartáveis, removidas).

## 3. Contrato de vídeos (após revisão da aula 07)

`origin/main` recebeu o commit `07fd113` (aula 07 em quatro cenas, revisão v2,
106 s). Website, backend e app foram revalidados:

| Aula | Arquivo | Duração | Range | Poster | VTT |
|---|---|---:|---|---|---|
| 1 | `o-que-e-dinheiro-v12.mp4` | 65 s | 206 | 200 | 200 |
| 2 | `por-que-o-dinheiro-tem-valor-v4.mp4` | 68 s | 206 | 200 | 200 |
| 3 | `como-o-dinheiro-surgiu-v3.mp4` | 82 s | 206 | 200 | 200 |
| 4 | `o-que-e-inflacao-v5.mp4` | 74 s | 206 | 200 | 200 |
| 5 | `por-que-100-hoje-nao-vale-o-mesmo-no-futuro-v3.mp4` | 65 s | 206 | 200 | 200 |
| 6 | `o-que-e-poder-de-compra-v3.mp4` | 67 s | 206 | 200 | 200 |
| 7 | `o-que-sao-juros-v2.mp4` | 106 s | 206 | 200 | 200 |
| 8 | `juros-simples-vs-compostos.mp4` | 87 s | 206 | 200 | 200 |

- `source=EXTERNAL` em todas as respostas.
- `frontend/__tests__/video-catalog.test.ts` e `learning.test.ts` passaram
  (47/47), garantindo paridade website/backend.
- O app consome `/api/v1/content/lessons/{slug}/video`; não há revisão
  hardcoded no mobile.

## 4. Play Console e declarações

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

## 5. RC 1.0.0

- `versionName=1.0.0`, `versionCode=10`.
- targetSdk 36, minSdk 24.
- CAMERA e RECORD_AUDIO bloqueadas no manifesto final.
- Build, hashes e testes: preencher após o build final.
- AAB não enviado à Play Store.

## 6. Pendências externas

1. Login no Play Console (conta real, sem pedir senha no chat).
2. Google Cloud OAuth client IDs/consent.
3. EAS/Firebase + service account no Render.
4. Testadores reais e 14 dias, se a conta exigir.
5. Hardware físico (ADB sem dispositivo).
6. Aprovação explícita para publicar.
