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
- Conta de teste: `m12.delete.*`, `m12.revoke.*` e `m12.final.*`
  (descartáveis, removidas).
- Reteste após o deploy final (29/11/2026, página com limpeza do rascunho local):
  - senha em branco em conta por e-mail → erro “Senha inválida” (401), conta
    preservada;
  - senha correta → “Solicitação concluída”;
  - `POST /api/v1/auth/refresh` com o cookie antigo → **401**;
  - token de acesso anterior → **401**;
  - login após exclusão → **404**;
  - link “Ir para exclusão de conta” presente em `/privacidade` e apontando
    para `/excluir-conta`.
- Contas criadas pelo Google: a UI permite deixar a senha em branco e o backend
  ignora a checagem quando `googleSub` existe. Regra verificada no código; o
  fluxo Google completo não foi testado por falta de credencial de teste.

## 3. Contrato de vídeos (após revisão da aula 07)

`origin/main` recebeu os commits `07fd113`/`ee35b2f` (aula 07 em quatro cenas, revisão v3,
106 s). Website, backend e app foram revalidados:

| Aula | Arquivo | Duração | Range | Poster | VTT |
|---|---|---:|---|---|---|
| 1 | `o-que-e-dinheiro-v12.mp4` | 65 s | 206 | 200 | 200 |
| 2 | `por-que-o-dinheiro-tem-valor-v4.mp4` | 68 s | 206 | 200 | 200 |
| 3 | `como-o-dinheiro-surgiu-v3.mp4` | 82 s | 206 | 200 | 200 |
| 4 | `o-que-e-inflacao-v5.mp4` | 74 s | 206 | 200 | 200 |
| 5 | `por-que-100-hoje-nao-vale-o-mesmo-no-futuro-v3.mp4` | 65 s | 206 | 200 | 200 |
| 6 | `o-que-e-poder-de-compra-v3.mp4` | 67 s | 206 | 200 | 200 |
| 7 | `o-que-sao-juros-v3.mp4` | 106 s | 206 | 200 | 200 |
| 8 | `juros-simples-vs-compostos.mp4` | 87 s | 206 | 200 | 200 |

- `source=EXTERNAL` em todas as respostas.
- `frontend/__tests__/video-catalog.test.ts` e `learning.test.ts` passaram
  (suíte 48/48), garantindo paridade website/backend.
- O app consome `/api/v1/content/lessons/{slug}/video`; não há revisão
  hardcoded no mobile.

## 4. Play Console e declarações

- Play Console: **BLOCKED** — sem sessão autenticada; redireciona para o site
  institucional. Não foi possível confirmar tipo de conta, data, tracks,
  assinatura ou política.
- Google Cloud: **não autenticado neste ambiente**; porém o website de produção
  já tem client ID público e o popup do Google abriu sem erro de client/origin.
  O login completo não foi executado por falta de credencial de teste. Detalhes
  em `docs/beta/M12_OAUTH_PUSH.md`.
- EAS: `eas whoami` → **Not logged in**.
- Firebase CLI: não instalado; `google-services.json` ausente. Push remoto
  permanece indisponível e não é anunciado como pronto.
- Financial Features: análise em `docs/beta/M12_FINANCIAL_FEATURES.md`;
  recomendação **Other** (educação/simulação fictícia), não submetida.
- Data Safety: matriz em `docs/beta/M12_DATA_SAFETY.md`; não submetida.
- Listing: `docs/beta/M12_LISTING.md`; não publicado.
- Beta kit: `docs/beta/M12_BETA_KIT.md`; track não criado.
- Testadores: nenhum inscrito; não simulado.

## 5. RC 1.0.0 — artefatos finais

| Item | Valor |
|---|---|
| AAB | `mobile/artifacts/investfacil-m12-release.aab` |
| AAB bytes | 42.078.651 |
| AAB SHA-256 | `9FC2DF010031C7759399FFEC6A397CDE8C1A820C6D37B07B6953A1CCFD6D6C7D` |
| Universal APK | `mobile/artifacts/investfacil-m12-universal-release.apk` |
| Universal bytes | 59.261.349 |
| Universal SHA-256 | `2D5135552FC3A3877C7636F8568592AD36FF8D094F83B0B158063B6707322EB0` |
| ARM64 APK | `mobile/artifacts/investfacil-m12-arm64-release.apk` |
| ARM64 bytes | 34.729.708 |
| ARM64 SHA-256 | `9A022B667B2BEC77548A8268D2478541B96A3A7820CAF62797F53900715FD30C` |
| versionName / Code | `1.0.0` / `10` |
| Package | `br.com.investfacil.app` |
| minSdk / targetSdk | 24 / **36** |
| ABIs | arm64-v8a, x86_64 |
| Permissões | sem CAMERA, RECORD_AUDIO ou armazenamento externo |
| Assinatura | CN=Invest Facil; SHA-256 `80:F0:AE:...:FA:55` |
| `zipalign -P 16` | universal e arm64: *Verification successful* |
| 16 KB ELF | LOAD align `0x4000` em `libappmodules.so` e `libc++_shared.so` |
| Segredos | nenhum `service_role`, private key, `AIza` ou PAT no AAB/APK |

Manifesto do AAB (bundletool) e badging do APK (aapt) confirmam os valores
acima. Não há `CAMERA`, `RECORD_AUDIO`, `READ_EXTERNAL_STORAGE` nem
`WRITE_EXTERNAL_STORAGE`.

### Deep links e App Links (AVD)

- `pm get-app-links br.com.investfacil.app` → domínio **verified**.
- `investfacil://metas`, `investfacil://renda-fixa` e `investfacil://paper`
  abriram as telas corretas (frio e quente).
- `https://invest-facil-beige.vercel.app/app/metas` **sem informar o pacote**
  abriu o app na tela de Metas — o novo `pathPrefix` funciona.
- `https://invest-facil-beige.vercel.app/app/aprender/aula/o-que-e-dinheiro`
  abriu o player da aula 1 (01:05).
- Capturas em `docs/evidence/m12/screens/`.

### Desempenho final (AVD)

- Cold start com backend aquecido: **4,1–4,8 s**; primeira abertura ~7,3 s.
- PSS: **117–157 MB**; Java heap 25,4 MB e native heap 37,4 MB na medição final.
- Nenhum crash nos fluxos de login, dashboard, metas, renda fixa, paper
  trading, aula/vídeo e exclusão.

### Testes

- Backend: **111/111** (`mvn test`).
- Frontend: **48/48** + `npm run build`.
- Mobile: **37/37** + `npx tsc --noEmit`.
- Exclusão web: `DELETE` 204, token antigo 401, login após exclusão 404.
- Vídeos: 8/8 endpoints 200 `EXTERNAL`, Range 206, poster/VTT 200.
- CI `main`: **success** (run `46334707066`, todos os gates).

O AAB **não** foi enviado à Play Store.

## 6. Pendências externas

1. Login no Play Console (conta real, sem pedir senha no chat).
2. Google Cloud OAuth client IDs/consent.
3. EAS/Firebase + service account no Render.
4. Testadores reais e 14 dias, se a conta exigir.
5. Hardware físico (ADB sem dispositivo).
6. Aprovação explícita para publicar.
