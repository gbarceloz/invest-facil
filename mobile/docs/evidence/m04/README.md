# Evidências M04 — distribuição e produção

**Data:** 25/11/2026
**Worktree:** `C:\Users\gabri\.local\share\opencode\worktree\8c6beb\lucky-otter`
**Host:** Windows 10 Pro, JDK 21.0.12.1, Android SDK 37, AVD Android 16 x86_64.
**Backend de teste:** Compose local (PostgreSQL 17 + API) em `localhost:8081/8082`.
**Storage de teste:** Supabase Storage local (CLI) em `127.0.0.1:54321`, bucket
privado `videos`, objeto `videos/m04-test.mp4` (MP4 H.264/AAC de 60 s, 21.672.427 B,
gerado localmente com FFmpeg).

## 1. Resultado por funcionalidade

| Item | Estado inicial | Implementação M04 | Teste/evidência | Pendência externa |
|---|---|---|---|---|
| ARM64 | APK só x86_64 | `expo-build-properties` com `arm64-v8a,x86_64`; release universal e ARM64 | AAB/APK contêm `lib/arm64-v8a` e `lib/x86_64`; APK x86_64 instalado no AVD | Smartphone ARM64 físico |
| Mídia assinada | demo público de 10 s | `expiresAt` no contrato, renovação por expiração, retomada de posição | Supabase Storage real, URL 200 → inválida após TTL, app retomou em 00:08/01:00 | Mídia editorial final e bucket de produção |
| Deep links | custom scheme já existia | retomada pós-login, lista fechada de rotas, App Links por env | `aula`, `modulo`, `biblioteca`, `redefinir-senha` e `perfil` via adb; login → aula | Host oficial e publicação de `assetlinks.json` |
| Push | inexistente | V8, endpoints, preferências, fila, Expo/FCM, canais, token/logout | Teste de integração backend; permissão contextual e UI no AVD; token indisponível sem Firebase/EAS | Projeto Firebase/EAS + entrega real |
| Câmera | não havia feature | nenhuma permissão adicionada | manifesto sem `CAMERA` | — |
| Assinatura | debug | keystore de upload fora do repo, guard de release, versão 0.4.0/4 | `apksigner` mostra certificado de upload; build sem keystore falha | Backup/credenciais sob custódia do proprietário |
| Backend produção | HTTP local | HTTPS obrigatório fora de development; URL do `render.yaml` | M04 usou host errado; M05 encontrou `invest-facil.onrender.com` com health **UP** | Deploy da versão nova |
| AAB | não existia | AAB universal assinado com upload key | `bundleRelease` + SHA-256 | Publicação na Play Store |

### Screenshots

| Arquivo | Evidência |
|---|---|
| `deep-link-login.png` | link de aula chega sem sessão e cai no login |
| `deep-link-aula-pos-login.png` | após autenticar, o destino pendente abre a aula correta |
| `deep-link-reset.png` | rota de redefinição com token pela URL |
| `video-assinado-renovado.png` | player em 00:08/01:00 após renovação da URL assinada |
| `notificacoes-preferencias.png` | tela contextual de notificações e preferências |
| `push-permissao.png` | diálogo Android solicitado somente após o toque |
| `push-sem-credenciais.png` | app informa que Firebase/EAS não está configurado |
| `release-login.png` | APK release universal final, assinado, abrindo no AVD |

As capturas de deep link, vídeo e push foram feitas no build **debug** (Metro)
para permitir login no backend local; `release-login.png` é do APK release
universal final, com backend HTTPS de produção indisponível (404).

## 2. ARM64 e artefatos

Configuração aplicada em `mobile/app.json`:

```json
["expo-build-properties", {
  "android": {
    "buildArchs": ["arm64-v8a", "x86_64"],
    "enableProguardInReleaseBuilds": true,
    "enableShrinkResourcesInReleaseBuilds": true,
    "useLegacyPackaging": false
  }
}]
```

- `aapt dump badging`: `native-code: 'arm64-v8a' 'x86_64'`.
- Bibliotecas nativas conferidas no AAB em `base/lib/arm64-v8a/*.so` e
  `base/lib/x86_64/*.so`.
- APK universal instalado e aberto no AVD x86_64; ABI ARM64 não foi executada
  por ausência de aparelho físico.
- `arm64-v8a` é a ABI primária de smartphones Android atuais; `x86_64` mantido
  para o emulador.

### Artefatos

| Artefato | Tamanho | SHA-256 | ABI |
|---|---:|---|---|
| `mobile/artifacts/investfacil-m04-arm64-release.apk` | 34.427.753 B | `4D6F2EC13719D1DAF525D9453005955746C6CA8213DC1646643822813576EA1F` | `arm64-v8a` |
| `mobile/artifacts/investfacil-m04-universal-release.apk` | 58.959.394 B | `BACA0E87F3111137037FA2B8D444B22B098F0AE5136C9EE5AD3BD87069D7EB94` | `arm64-v8a` + `x86_64` |
| `mobile/artifacts/investfacil-m04-release.aab` | 41.580.228 B | `434609CE38C03197279F813F5FC7290E7D6C0C5094A058479627D5147076A842` | `arm64-v8a` + `x86_64` |

- AAB: 26 bibliotecas nativas por ABI, `index.android.bundle` de ~4,49 MB.
- `apksigner`: certificado `CN=Invest Facil` (upload), SHA-256
  `80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`.
- `zipalign -c -P 16`: **Verification successful** (alinhamento 16 KB).
- Release sem `application-debuggable`, sem cleartext e sem permissões de
  storage/overlay; apenas `POST_NOTIFICATIONS` além das permissões padrão de
  rede/vibração.

## 3. Mídia assinada real

1. Bucket privado `videos` criado no Supabase Storage local.
2. MP4 de 60 s gerado localmente e enviado por `POST /storage/v1/object/videos/...`.
3. `GET /api/v1/content/lessons/por-que-educacao-financeira/video` respondeu:
   `source=SUPABASE`, `mime=video/mp4`, `durationSeconds=60`,
   `expiresAt=...` e URL no host público `10.0.2.2:54321`.
4. Download da URL assinada: **200** imediatamente; após `expiresIn=5` e 8 s:
   **400** (URL inválida), provando a expiração.
5. No app, o player carregou 01:00 e, após a renovação automática, retomou em
   **00:08/01:00** sem perder a aula.
6. A URL completa e o token não são reproduzidos neste documento.

## 4. Deep links e App Links

Rotas validadas com `adb shell am start -a android.intent.action.VIEW -d ...`:

| URL | Resultado |
|---|---|
| `investfacil://aula/por-que-educacao-financeira` (sem sessão) | login; após autenticar, abriu a aula 1 |
| `investfacil://modulo/primeiros-passos` | módulo “Primeiros passos” |
| `investfacil://biblioteca` | biblioteca |
| `investfacil://redefinir-senha?token=invalid` | tela de redefinição, token inválido |
| `investfacil://perfil` | perfil |

- Rotas são validadas contra uma lista fechada; `//host`, `../`, `http://` e
  caminhos desconhecidos são rejeitados (teste Jest).
- App Links: `plugins/with-m04-android.js` adiciona intent-filter `autoVerify`
  com `pathPrefix` para as rotas reais do site (`/app/aprender/aula`,
  `/app/aprender/modulo`, `/app/biblioteca`, `/entrar`, reset etc.) quando
  `APP_LINK_HOST` é definido.
- `+native-intent.tsx` mapeia os caminhos do site para as rotas internas antes
  do Expo Router (ex.: `/app/aprender/aula/ipca` → `/aula/ipca`), então o mesmo
  link HTTPS abre o app e continua funcionando no site quando o app não está
  instalado.
- `frontend/public/.well-known/assetlinks.json` e
  `mobile/docs/app-links/assetlinks.json` contêm o package e o fingerprint de
  upload; `scripts/generate-assetlinks.mjs` gera o arquivo por host.
- O Next dev serviu `/.well-known/assetlinks.json` com **200
  application/json** e o fingerprint correto.
- O host oficial do site não está definido no repositório; nenhum domínio foi
  inventado. Publicar `assetlinks.json` no domínio oficial e validar com
  `adb shell pm get-app-links br.com.investfacil.app` é pendência do proprietário.

## 5. Push notifications

Backend:
- `V8__push_notifications.sql`: `push_devices`, `notification_preferences`,
  `push_deliveries`, RLS/FORCE RLS, grants e políticas.
- Endpoints: `POST/DELETE /api/v1/notifications/devices`,
  `GET/PUT /api/v1/notifications/preferences`, `POST /test`.
- `PushNotificationService`: upsert por hash do token, revogação, preferências,
  deduplicação (`user_id,dedupe_key`), fila com retry, gatilhos de conquista,
  nível e lembrete horário.
- `ExpoPushSender` (sem segredo no app) e `FcmPushSender` (service account
  somente via `FCM_SERVICE_ACCOUNT_JSON`).
- Teste `NotificationFlowIntegrationTest`: registro, preferências, test endpoint
  sem provedor (503), revogação e ausência de token na resposta.

Mobile:
- `expo-notifications`/`expo-device`; canal `default`, `achievements`,
  `reminders`.
- Permissão solicitada somente em **Perfil → Notificações**, com explicação.
- Token registrado após login/foreground, deduplicado no backend, removido no
  logout; toque abre rota interna validada.
- UI mostra “token não pôde ser gerado” quando não há `EAS_PROJECT_ID` nem
  Firebase; não simula entrega.

Pendente: criar projeto Firebase/EAS, colocar `google-services.json` no build
(quando aplicável), definir `FCM_PROJECT_ID`/`FCM_SERVICE_ACCOUNT_JSON` no
servidor e validar uma entrega real. Nenhuma credencial foi commitada.

## 6. Assinatura, versão e AAB

- Package: `br.com.investfacil.app` (mantido; identidade já usada nas versões
  anteriores).
- Versão: `0.4.0`, versionCode `4`.
- Keystore de upload: `C:\Users\gabri\.investfacil-m04\keys\investfacil-upload.jks`
  (fora do repositório), alias `investfacil-upload`, RSA 4096, validade 10.000
  dias.
- Credenciais em `C:\Users\gabri\.investfacil-m04\signing.env` com ACL restrita;
  backup local em `C:\Users\gabri\.investfacil-m04\backup\` (keystore + env).
  Não versionadas nem impressas; o proprietário deve mover para custódia
  definitiva.
- Fingerprint SHA-256 do certificado:
  `80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`.
- `plugins/with-m04-android.js` lê a keystore de `ANDROID_UPLOAD_KEYSTORE`,
  `ANDROID_UPLOAD_STORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS` e
  `ANDROID_UPLOAD_KEY_PASSWORD`.
- Release sem keystore falha com mensagem explícita
  (`Release exige ANDROID_UPLOAD_KEYSTORE...`).
- `apksigner verify --print-certs` confirma certificado de upload (não debug).
- AAB e APK usam R8/shrinkResources; release não é debuggable e não permite
  cleartext.
- `targetSdkVersion=36` atende à exigência do Google Play para novos apps e
  atualizações desde 31/08/2026 (Android 16/API 36). `minSdk=24`.
- `zipalign -P 16` passou; o alinhamento de 16 KB exigido para atualizações a
  partir de 2027 está presente neste build.

## 7. Backend de produção

- `resolveApiBaseUrl` exige HTTPS fora de `development` e não aceita localhost,
  IP local ou HTTP.
- URL configurada: `https://invest-facil.onrender.com`, definida no
  `render.yaml` como serviço `investfacil-api`.
- Em 25/11/2026 o host testado era `investfacil-api.onrender.com` e respondeu
  **404**. A M05 descobriu o host correto `invest-facil.onrender.com`, cujo
  `/actuator/health` responde **200 UP**; ver `evidence/m05/README.md`.
- O AAB/APK de produção contém a URL HTTPS; login de produção não foi validado
  por essa indisponibilidade. Nenhum mock ou token de desenvolvimento foi usado
  no release.

## 8. Câmera e permissões

- Nenhuma funcionalidade do produto requer câmera. Nenhuma permissão `CAMERA`
  foi declarada.
- Release remove `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE` e
  `WRITE_EXTERNAL_STORAGE` via `android.blockedPermissions`.
- `allowBackup=false` e as regras do SecureStore continuam aplicadas.

## 9. Performance (emulador, release x86_64)

Medições com `adb shell am start -W`, `dumpsys meminfo`, `dumpsys gfxinfo` e
`top` no AVD Android 16 (WHPX), após instalar o APK release universal. Não são
métricas de hardware físico.

| Métrica | Resultado |
|---|---|
| Cold start (primeira instalação) | 1.854 ms |
| Cold start (release final) | 1.265 ms / 1.181 ms |
| PSS idle na tela de login | 82.374 KB |
| PSS após primeira renderização | 121.684 KB |
| CPU idle | 0,0% |
| Frames coletados em transição curta | 8 |
| Janky frames | 5 (62,5%) — amostra pequena, transição de navegação |
| Frame time p50 / p90 | 85 ms / 200 ms |

A amostra de frames é insuficiente para declarar FPS estável; não foi medida
performance de lista longa, player em tela cheia ou hardware ARM64. O cold start
de ~1,2 s e o PSS de ~82 MB são aceitáveis para o MVP no emulador.

## 10. Segurança e qualidade

- `npm run typecheck` passou; Jest **30/30** (6 suítes), incluindo deep links,
  App Link mapping e open redirect.
- Backend: **65/65 testes**, 0 falhas, incluindo `NotificationFlowIntegrationTest`,
  `FlywaySecurityIntegrationTest` (V1–V8) e `RlsIsolationIntegrationTest`
  (21 tabelas, 76 policies).
- `apksigner`/`aapt` verificam assinatura, ABI, targetSdk e ausência de
  debuggable/cleartext.
- Nenhum segredo versionado; `signing.env`, keystore, service key local e URLs
  assinadas ficaram fora do repositório/evidência.
- Migração V8 é aditiva; site e endpoints web preservados.

## 11. Dispositivo físico

`adb devices -l` não listou nenhum dispositivo autorizado neste host durante a
M04; por isso a instalação/teste em smartphone ARM64 físico não foi executado.
O APK `arm64-v8a` foi gerado, assinado e verificado estaticamente (ABI, 26
bibliotecas nativas e alinhamento 16 KB). A validação funcional de login,
SecureStore, vídeo, deep links e push ocorreu no AVD x86_64, que não substitui
um teste físico.

## 12. Pendências externas inevitáveis

1. Deploy do backend atual no Render (host `invest-facil.onrender.com` está UP,
   mas sem os endpoints mobile/V8).
2. Publicação de `.well-known/assetlinks.json` no domínio oficial
   `invest-facil-beige.vercel.app`.
3. Firebase/EAS para token e entrega real de push.
4. Smartphone Android ARM64 para teste físico.
5. Backup seguro da keystore de upload e decisão sobre custódia das credenciais.
6. Mídia editorial final no bucket de produção.
