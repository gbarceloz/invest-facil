# Invest Fácil — aplicativo mobile

Aplicativo React Native (Expo) do Invest Fácil. Coexiste com o site Next.js no
mesmo repositório, consome o mesmo backend Spring Boot e preserva a identidade
visual do produto: fundo escuro, acento amarelo, Plus Jakarta Sans e a marca de
três faixas.

> **Status:** M05 com artefatos de produção e sincronização com o website. O app
> tem ABIs `arm64-v8a` + `x86_64`, deep
> links/App Links para o domínio oficial, infraestrutura push, assinatura de
> upload e AAB. O backend real é `https://invest-facil.onrender.com` (health UP)
> e o site oficial é `https://invest-facil-beige.vercel.app`. A produção já tem
> onboarding (`/onboarding/estimate|me`), progresso de vídeo, fichas/streak e os
> endpoints mobile de sessão/notificações (`/auth/mobile/*`, `/notifications/*`).
> O onboarding conversacional, a saúde financeira no dashboard e o fluxo vídeo →
> quiz → fichas estão implementados no mobile.
> Assetlinks foram publicados e verificados; Firebase/EAS, vídeo assinado remoto
> e validação em smartphone físico seguem pendentes de credenciais/publicação/dispositivo.
> Veja [Android nativo](#android-nativo-m03),
> [M04](#m04--distribuição-e-produção), [M05](#m05--sincronização-com-o-website),
> [Validação](#validação) e limitações.

## Stack

| Camada | Escolha | Motivo |
|---|---|---|
| Runtime | Expo SDK 58 / React Native 0.88 / React 19.3 | Toolchain atual, Android first, iOS futuro |
| Linguagem | TypeScript estrito | Contratos explícitos e refatoração segura |
| Navegação | Expo Router (file-based, sobre React Navigation) | Deep links, tabs, stack e tipagem de rotas |
| Estado de servidor | TanStack Query 5 | Cache, retry, loading/error e invalidação |
| Estado de sessão | Zustand 5 | Store pequena, sem boilerplate |
| Persistência segura | Expo SecureStore | Refresh token no Keystore/Keychain |
| Ícones | lucide-react-native | Mesma iconografia do site |
| Marca/gráficos | react-native-svg | Logo e anel de nível sem imagens raster |
| Vídeo | expo-video | Player nativo, sem WebView |
| Fontes | Plus Jakarta Sans (5 pesos) | Identidade tipográfica do site |

Não há WebView como substituto da implementação. O build web existe apenas para
inspeção visual local; o produto oficial é mobile.

## Estrutura

```text
mobile/
├── src/
│   ├── app/                 # rotas Expo Router
│   │   ├── (auth)/          # entrar, cadastro, recuperar/redefinir, verificar
│   │   ├── (tabs)/          # início, aprender, progresso, perfil
│   │   ├── aula/[slug].tsx  # aula + vídeo + conclusão
│   │   ├── quiz/[slug].tsx  # quiz, resultado, revisão e fichas
│   │   ├── comecar.tsx      # onboarding conversacional + saúde financeira
│   │   ├── modulo/[slug].tsx
│   │   ├── biblioteca/      # artigos e detalhe
│   │   ├── bitcoin.tsx      # cotação + gráfico nativo
│   │   ├── simulador.tsx    # juros compostos + cenários salvos
│   │   └── seguranca.tsx    # MFA e troca de senha
│   ├── components/          # UI base, marca, dashboard, aprendizado, progresso
│   ├── features/            # queries e telas de apoio por domínio
│   ├── services/            # API, sessão, SecureStore, React Query
│   ├── stores/              # auth store
│   ├── theme/               # design tokens
│   ├── types/               # contratos da API
│   └── utils/               # formatação e ambiente
├── assets/brand/            # ícone, adaptive icon, splash, favicon
├── tools/                   # mock API e preview mobile (não vão para o bundle)
├── tests/                   # Jest
├── app.json
├── package.json
└── README.md
```

## Executar

Pré-requisitos: Node 20+, backend do Invest Fácil e um emulador Android ou o
app Expo Go em um dispositivo físico.

```powershell
cd mobile
npm install
Copy-Item .env.example .env.local   # ajuste EXPO_PUBLIC_API_URL se necessário
npm start
```

`EXPO_PUBLIC_API_URL`:

- Emulador Android: `http://10.0.2.2:8081` (padrão quando a variável não existe).
- Simulador iOS/web: `http://localhost:8081`.
- Dispositivo físico: `http://IP_DA_MAQUINA:8081`, na mesma rede Wi-Fi.

O app usa endpoints mobile dedicados (`/auth/mobile/login`,
`/auth/mobile/refresh`, `/auth/mobile/mfa/verify`) que devolvem o refresh token
no corpo, sem depender de cookie. O token é gravado no SecureStore e rotacionado
a cada refresh. O endpoint legado com cookie continua como fallback para
backends antigos. **Nunca habilite `EXPOSE_DEV_TOKENS` em produção.**

Comandos úteis:

```powershell
npm run typecheck
npm test
npm run export:android
npm run sync:test       # backend real: site<->app + XP idempotente
npm run account:test    # backend real: MFA + troca de senha
npm run mock:api        # dados fictícios para validação visual offline
node tools/static-server.mjs dist/web 3000   # preview web na origem do CORS
```

## Android nativo (M03)

O projeto nativo é gerado por `expo prebuild` e fica em `mobile/android/`
(ignorado pelo git). Toolchain validada neste host:

| Item | Versão/configuração |
|---|---|
| JDK | Microsoft OpenJDK 21.0.12.1 (`~/.jdks/ms-21.0.12.1`) |
| Android SDK | `%LOCALAPPDATA%\Android\Sdk` |
| platform-tools / emulator | 37.0.3 / 37.3.10 |
| Plataforma / build-tools | android-37.0 / 37.0.0 (36.0.0 também instalado) |
| NDK / CMake | 27.1.12297006 / 3.22.1 |
| Gradle | 9.4.1 |
| compileSdk / targetSdk / minSdk | 37 / 36 / 24 (Expo SDK 58, RN 0.88) |
| ABIs de release | `arm64-v8a` + `x86_64` (universal) |
| Versão | `0.9.0` / versionCode `9` |
| AVD | `InvestFacil_Android`, Pixel 7, Android 16 (API 36), x86_64, 4 GB RAM |
| Aceleração | WHPX instalado e utilizável |

```powershell
# AVD (uma vez)
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\avdmanager.bat" create avd `
  -n InvestFacil_Android -k "system-images;android-36;google_apis;x86_64" `
  -d pixel_7 --force

# emulador + Metro + app
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd InvestFacil_Android `
  -no-snapshot -no-boot-anim -no-audio -gpu swiftshader_indirect
npx expo start --port 8083
cd android
.\gradlew.bat app:assembleDebug -PreactNativeDevServerPort=8083 `
  -PreactNativeArchitectures=arm64-v8a,x86_64 --no-daemon
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

### Caminho curto no Windows (MAX_PATH)

O CMake/Ninja do Android ainda falha quando o caminho absoluto do objeto passa
de 260 caracteres no Windows 10 sem `LongPathsEnabled`. Neste host o worktree
longo estourou o limite em `react-native-screens`/codegen. O build foi feito
numa cópia real curta (por exemplo, `C:\IFM`), com staging do CMake fora do
módulo:

```gradle
// android/app/build.gradle (projeto gerado; ajuste local)
android {
    externalNativeBuild {
        cmake {
            buildStagingDirectory = file('C:/b')
        }
    }
}
```

`C:/b` é curto de propósito: `Debug` coube com um caminho um pouco maior, mas
`RelWithDebInfo` (release) estourou 260 com `C:/ifmbuild/cxx`. Não é necessário
mudar o código JS. Em outra máquina, use um caminho curto (`C:\app`) ou habilite
long paths por política administrativa.

### APKs e AAB (M04)

- Debug universal (Metro): `android/app/build/outputs/apk/debug/app-debug.apk`.
- Release universal assinado com upload key:
  `android/app/build/outputs/apk/release/app-release.apk`.
- **AAB** assinado com upload key:
  `android/app/build/outputs/bundle/release/app-release.aab`.
- Cópias locais ignoradas pelo git em `artifacts/` (M03, M04 e M05), com
  tamanhos e SHA-256 nas evidências.
- M05 (API/App Link host corretos):
  `artifacts/investfacil-m05-arm64-release.apk`,
  `artifacts/investfacil-m05-universal-release.apk`,
  `artifacts/investfacil-m05-release.aab`.
- M07 (`0.5.0`, versionCode 5, exclusão de conta e privacidade):
  `artifacts/investfacil-m07-arm64-release.apk`,
  `artifacts/investfacil-m07-universal-release.apk`,
  `artifacts/investfacil-m07-release.aab`.
- M08 (`0.6.0`, versionCode 6, metas financeiras):
  `artifacts/investfacil-m08-arm64-release.apk`,
  `artifacts/investfacil-m08-universal-release.apk`,
  `artifacts/investfacil-m08-release.aab`.
- M09 (`0.7.0`, versionCode 7, renda fixa/CDI):
  `artifacts/investfacil-m09-arm64-release.apk`,
  `artifacts/investfacil-m09-universal-release.apk`,
  `artifacts/investfacil-m09-release.aab`.
- M10 (`0.8.0`, versionCode 8, paper trading + renda fixa revisada):
  `artifacts/investfacil-m10-arm64-release.apk`,
  `artifacts/investfacil-m10-universal-release.apk`,
  `artifacts/investfacil-m10-release.aab`.
- M11 (`0.9.0`, versionCode 9, vídeos reais + paridade + avatar):
  `artifacts/investfacil-m11-arm64-release.apk`,
  `artifacts/investfacil-m11-universal-release.apk`,
  `artifacts/investfacil-m11-release.aab`.
- O release usa HTTPS (`EXPO_PUBLIC_API_URL`), não permite cleartext e remove
  permissões de storage/system overlay. O debug mantém cleartext apenas para o
  backend local.
- ABI `arm64-v8a` empacotada para smartphones; `x86_64` para o emulador.

Assinatura: a keystore de upload fica **fora do repositório** em
`C:\Users\gabri\.investfacil-m04\keys\investfacil-upload.jks`; as credenciais
ficam em `signing.env` no mesmo diretório protegido. O build de release falha se
`ANDROID_UPLOAD_KEYSTORE` não estiver definido (exceto com
`-PallowDebugReleaseSigning=true`, apenas para teste local). O certificado de
upload tem SHA-256
`80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`.

Evidências M03: [`docs/evidence/m03/README.md`](docs/evidence/m03/README.md).
Evidências M04: [`docs/evidence/m04/README.md`](docs/evidence/m04/README.md).
Evidências M05: [`docs/evidence/m05/README.md`](docs/evidence/m05/README.md).
Evidências M06: [`docs/evidence/m06/README.md`](docs/evidence/m06/README.md).
Evidências M07: [`docs/evidence/m07/README.md`](docs/evidence/m07/README.md).
Evidências M08: [`docs/evidence/m08/README.md`](docs/evidence/m08/README.md).
Evidências M09: [`docs/evidence/m09/README.md`](docs/evidence/m09/README.md).
Evidências M10: [`docs/evidence/m10/README.md`](docs/evidence/m10/README.md).
Evidências M11: [`docs/evidence/m11/README.md`](docs/evidence/m11/README.md).

## M04 — Distribuição e produção

### Ambientes e backend

`EXPO_PUBLIC_APP_ENV` aceita `development`, `staging` e `production`. Fora de
development, `EXPO_PUBLIC_API_URL` é obrigatória, absoluta e **HTTPS**; o app
falha fechado se a configuração estiver ausente ou usar HTTP/localhost. O build
de produção usa `https://invest-facil.onrender.com` (serviço definido no
`render.yaml`). O health check responde **200 UP** após eventual cold start do
Render free (o primeiro request pode retornar 503). A produção expõe onboarding,
progresso de vídeo, fichas/streak, `/auth/mobile/*` e `/notifications/*`; o
fallback legado de login permanece apenas para compatibilidade.

```powershell
$env:EXPO_PUBLIC_APP_ENV='production'
$env:EXPO_PUBLIC_API_URL='https://invest-facil.onrender.com'
$env:APP_LINK_HOST='invest-facil-beige.vercel.app'
npx expo prebuild --platform android --no-install
```

### Deep links e App Links

Custom scheme `investfacil://`:

- `investfacil://aula/{slug}`
- `investfacil://modulo/{slug}`
- `investfacil://biblioteca` e `investfacil://biblioteca/{slug}`
- `investfacil://entrar`, `/cadastro`, `/recuperar-senha`,
  `/redefinir-senha?token=...`, `/verificar-email?token=...`
- `investfacil://perfil`, `/progresso`, `/aprender`, `/bitcoin`, `/simulador`

Se o link chegar sem sessão, o destino é preservado e retomado após o login. A
lista de rotas é fechada (`src/features/deep-links/routes.ts`) para impedir open
redirect. O App Links HTTPS é habilitado pelo plugin `with-m04-android` quando
`APP_LINK_HOST` é definido; `scripts/generate-assetlinks.mjs` gera
`.well-known/assetlinks.json` com package e fingerprints. O host e os
pathPrefixes são injetados durante `expo prebuild`; rode o prebuild com
`APP_LINK_HOST` antes de gerar o APK/AAB (um build sem prebuild perde os
filtros). O domínio oficial é
`https://invest-facil-beige.vercel.app`; o `assetlinks.json` foi publicado em
28/11/2026 e o domínio está `verified` no Android (M06).

### Push notifications

O backend tem tabelas `push_devices`, `notification_preferences` e
`push_deliveries` (V14), endpoints `/api/v1/notifications/*`, fila com retry,
preferências e lembretes horários. Provedores:

- **Expo Push** quando o app tem `EAS_PROJECT_ID`;
- **FCM HTTP v1** quando `FCM_PROJECT_ID` e `FCM_SERVICE_ACCOUNT_JSON` existem no
  servidor.

O app só pede permissão na tela **Perfil → Notificações**, com explicação
contextual; canais Android `default`, `achievements` e `reminders`; token
registrado após login, renovado no foreground e removido no logout; toque na
notificação abre rota interna validada. Sem Firebase/EAS, a tela informa que o
token não pôde ser gerado e não simula entrega. Nenhuma credencial fica no APK.

### Câmera e recursos nativos

Não existe funcionalidade de produto que exija câmera. Nenhuma permissão de
câmera foi adicionada. Storage externo e overlay de debug também foram removidos
do release (`blockedPermissions`).

### Vídeo assinado

O backend devolve `source`, `expiresAt` e URL assinada. O app calcula o refetch
antes do vencimento e, em erro do player, renova uma vez; a posição é preservada
ao trocar a URL. A validação M04 usou Supabase Storage local real (bucket privado
`videos`, MP4 de 60 s), confirmou URL 200 antes e inválida após a expiração, e o
player retomou em 00:08 após renovar. Veja `docs/evidence/m04/README.md`.

## M05 — Sincronização com o website

- **Onboarding conversacional:** `comecar.tsx` reproduz as etapas do
  `/comecar` (objetivos, situação, valores, reserva, dívidas, aprendizado,
  gatilhos, rotina e nome). O cálculo usa `POST /api/v1/onboarding/estimate`
  (público, sem persistir) e o salvamento usa `PUT /api/v1/onboarding/me`.
  Um gate no root layout leva usuários sem perfil para `/comecar`; backend
  antigo (404/401) não bloqueia o app.
- **Saúde financeira:** quando o perfil está completo, o dashboard mostra o
  card com faixa, score, recomendação e oportunidade.
- **Vídeo → quiz → fichas:** ao terminar o player, o app envia
  `POST /api/v1/progress/lessons/{id}/video`; o servidor exige posição mínima
  de 90% da duração. Se o registro falhar, a tela oferece nova tentativa sem
  obrigar a reassistir. O quiz só abre com vídeo assistido e fichas > 0; cada
  reprovação consome 1 ficha, e `NO_FICHAS` leva ao estado “sem fichas”.
- **Conclusão:** no backend novo o quiz aprovado conclui a aula
  automaticamente; o endpoint legado de conclusão também exige vídeo + quiz.
  O app só mostra “Registrar conclusão” quando essas duas condições já foram
  cumpridas. No backend antigo, o caminho manual anterior é preservado.
- **Compatibilidade:** os campos novos são opcionais nos tipos. A presença de
  `videoWatched`/`canStartQuiz`/`quizPassed` identifica o backend novo; a
  ausência mantém o fluxo legado, com a autorização final no submit.
- **Produção:** o backend expõe onboarding, vídeo, fichas/streak,
  `/auth/mobile/*` e `/notifications/*`. O login mobile, refresh rotativo, reuso
  rejeitado, preferências e registro/revogação de dispositivo foram validados
  em produção (M06). A entrega real de push ainda depende de Firebase/EAS e de
  um dispositivo com token válido.
- **Não adaptado:** login Google nativo (exige OAuth client Android), motion/
  scroll reveal da landing, tela dedicada de histórico de streak/fichas e push
  real (Firebase/EAS). Detalhes e bloqueios em
  [`docs/evidence/m05/README.md`](docs/evidence/m05/README.md).

## Autenticação e sessão

- Access token JWT fica **somente em memória** e vai no header `Authorization`.
- Refresh token opaco é devolvido pelos endpoints mobile, persistido no
  SecureStore e rotacionado a cada refresh.
- Se um backend antigo não tiver o endpoint mobile (404 ou 401 “Autenticação
  necessária” antes do controller), o cliente cai para o endpoint web/cookie.
- Um único refresh concorrente é compartilhado; 401 em rota protegida renova e
  repete a requisição uma vez.
- Logout limpa tokens, usuário e cache do React Query.
- MFA TOTP é suportado no login, na ativação e na desativação; o challenge fica em
  memória e expira em 5 min.
- Troca de senha revoga todas as sessões e leva o app ao login.

### Sessão em produção

Os endpoints mobile resolvem o problema do cookie jar: o refresh token é
explícito, armazenado no Keystore/Keychain. A validação no dispositivo físico
continua pendente, mas o fluxo não depende mais de `EXPOSE_DEV_TOKENS`. O access
token continua em memória; nenhum token vai para AsyncStorage ou arquivo de
configuração.

## Backend e contratos

- Base: `/api/v1`, REST JSON, Spring Boot.
- Erros: envelope `ApiError` (`status`, `code`, `message`, `details`, `requestId`).
- M02 adicionou três endpoints mobile pequenos e testados:
  `/auth/mobile/login`, `/auth/mobile/refresh`, `/auth/mobile/mfa/verify`.
  O fluxo web e os cookies existentes não foram alterados.
- Os tipos em `src/types/api.ts` foram copiados dos contratos usados pelo site
  (`frontend/lib/types.ts`). A fonte de verdade continua sendo o backend/OpenAPI.
  A extração para um pacote compartilhado fica para quando houver mais de um
  consumidor mobile estável; evitar duplicação agora não justifica acoplar o site.

## Identidade visual

Tokens em `src/theme/tokens.ts`:

- fundo `#090909`, superfície `#111111`, borda `rgba(255,255,255,0.08)`;
- acento `#FACC15`, acento claro `#FDE047`, acento escuro `#EAB308`;
- texto `#FAFAFA`, secundário `#A3A3A3`, muted `#737373`;
- raios 8/12/16/20, espaçamento 4–40, tipografia Plus Jakarta Sans;
- halos radiais discretos no fundo, cards escuros, eyebrows em caixa alta.

Componentes base: `AppText`, `Screen`, `Card`, `Button`, `TextField`,
`ProgressBar`, `Alert`, `Skeleton`, `EmptyState`, `ErrorState`, `StatTile`,
`StackHeader`, `Logo`, `BrandMark`, `GlowBackdrop`, `LevelRing`.

## Funcionalidades migradas (M02)

| Área | Estado |
|---|---|
| Fundação, tema, navegação, splash, ícones | Implementado |
| Login, cadastro, verificação, recuperação e redefinição de senha | Implementado |
| MFA TOTP: login, ativação e desativação | Implementado |
| Sessão persistente com refresh rotativo e SecureStore | Implementado |
| Dashboard (próxima missão, XP, progresso, Bitcoin) | Implementado |
| Mapa de aprendizado por trilhas/módulos + busca | Implementado |
| Detalhe de módulo e lista de aulas | Implementado |
| Aula: vídeo, conteúdo markdown, conclusão e XP | Implementado |
| Quiz: questões, envio, resultado, revisão e XP idempotente | Implementado |
| Progresso: nível, estatísticas, conquistas, atividade, XP | Implementado |
| Biblioteca: lista e artigo com markdown/fonte | Implementado |
| Bitcoin: cotação, métricas e gráfico 24h/7d em SVG | Implementado |
| Simulador: cálculo, comparação, gráfico e cenários salvos | Implementado |
| Perfil: edição de nome, sessões, MFA e senha | Implementado |
| Metas financeiras persistentes (criar/editar/aportar/retirar/pausar) | Implementado e validado em produção (M08) |
| Renda fixa, CDI, Selic e comparador educativo | Implementado; API validada em produção (M09/M10) |
| Paper trading com carteira fictícia e histórico | Implementado e testado localmente (M10) |
| Exclusão de conta com anonimização LGPD | Implementado e validado em produção (M07) |
| Privacidade no website e aceite no onboarding | Implementado (M07) |
| Paper trading/carteira/ordens/ranking | **Não existe no produto atual**; não inventar |

## Validação

Executado neste ambiente:

- `npm run typecheck` — passou.
- `npm test` — **36 testes** em 7 suítes (formatação, cliente HTTP, refresh,
  endpoints mobile, tokens, progresso, regras de fichas/quiz e exclusão).
- `npx expo-doctor` — **20/20 checks**.
- `npx expo install --check` — dependências compatíveis com o SDK 58.
- `npx expo export --platform android` — bundle Hermes de 5,6 MB, 31 assets.
- `npx expo export --platform web` — export SPA concluído.
- `mvn -Pdocker-desktop-newapi test` — **86 testes backend**, incluindo os
  testes de endpoints mobile, push, onboarding, exclusão de conta e segurança; 0 falhas.
- `npm test` no frontend web — **40 testes**, 0 falhas.
- `npm run sync:test` — duas sessões reais (site/app): 70 XP após aula, 120 XP
  após quiz, mesmo nível/conquistas, XP estável em submissões concorrentes,
  refresh rotacionado e reuso rejeitado.
- `npm run account:test` — MFA setup/enable/login/disable e troca de senha com
  revogação da sessão antiga, tudo contra o backend real.
- Site Next.js em `localhost:3000` e app web em viewport 390×844 contra o mesmo
  backend: mesmo XP, nível, conquistas, próxima aula e MFA.
- **Android nativo (M03):** build debug e release concluídos no Gradle 9.4.1;
  instalação no AVD Android 16; login real; dashboard com 310 XP, nível 2,
  2 aulas e 4/7 conquistas; force-stop/reabertura manteve a sessão via
  SecureStore; vídeo MP4 reproduziu (00:04/00:10); aula 3 concluída (+50 XP);
  quiz 2/2 (100%, +30 XP); dashboard final com 490 XP, 3/31 aulas e 5/7
  conquistas. API e site passaram a exibir os mesmos 490 XP, 3 missões, 5/7 e
  a mesma próxima aula (`inflacao-poder-de-compra`).
- APK debug instalado e aberto pelo Metro; APK release standalone instalado e
  autenticado sem Metro (JS embutido), com o mesmo estado final e vídeo
  reproduzindo (00:05/00:10).
- **M04:** APK universal e AAB assinados com upload key; ABIs `arm64-v8a` e
  `x86_64` verificadas; release sem cleartext/debuggable e sem permissões de
  storage/overlay; deep links de aula/módulo/biblioteca/reset validados, com
  retomada pós-login; mídia assinada real em Supabase Storage local, expiração
  confirmada e player retomando em 00:08 após renovação; permissão push
  contextual e registro/token backend cobertos por teste de integração.
- **M05:** onboarding nativo, card de saúde financeira, registro de vídeo,
  fichas e gate de quiz implementados; typecheck e 35/35 testes passaram; APK
  universal, ARM64 e AAB assinados novamente. O APK universal foi instalado e
  aberto no AVD; o login de teste encontrou o Render em cold start (503) e o
  app exibiu erro de conexão, sem crash. Nova tentativa após o health voltar a
  200 não foi refeita porque o emulador foi encerrado.
- **M06:** `assetlinks.json` publicado na Vercel (**200**) e App Links
  `verified`; `/comecar`, aula e quiz abriram o app. Backend com auth mobile,
  notificações e migration V14 publicado no Render; OpenAPI **50 paths** e
  login/refresh/device/preferências testados em produção. 85/85 testes Maven.
  Conta demo validou onboarding, dashboard, aula e gate de quiz; sessões
  revogadas depois. Evidências em `docs/evidence/m06/`.
- **M07:** exclusão de conta LGPD implementada e validada em produção
  (`DELETE /users/me` → 204; relogin e token antigo → 401); página
  `/privacidade` publicada (200); dashboard mostra meta de reserva e poupança
  mensal; APK/AAB `0.5.0` (versionCode 5) assinados; 36/36 testes mobile e
  86/86 backend. Evidências em `docs/evidence/m07/`.
- **M08:** metas financeiras persistentes no backend (V16), website `/app/metas`
  e mobile; criação, aporte, retirada, pausa, conclusão, histórico e resumo
  sincronizados. Validado em produção (R$ 500/1.000 = 50%) e no AVD. APK/AAB
  `0.6.0` (versionCode 6), 93/93 backend, 36/36 mobile e 43/43 frontend.
  Evidências em `docs/evidence/m08/`.
- **M09:** simulador de renda fixa/CDI/Selic com API única, website
  `/app/renda-fixa` e mobile `/renda-fixa`; juros compostos, tributação
  estimada, inflação, custos e premissas explícitas. Produção validou CDI
  100% → R$ 1.120 e CDB com imposto/custos → R$ 1.086. 97/97 backend,
  36/36 mobile. APK/AAB `0.7.0` (versionCode 7). Evidências em
  `docs/evidence/m09/`.
- **M10:** paper trading persistente com carteira, compra/venda, preço médio,
  resultado realizado/não realizado, histórico idempotente, reset e evolução;
  website `/app/paper` e mobile `/paper`. Renda fixa revisada (dias corridos,
  IR por aporte, IOF e poupança). Fallback BRL do Mercado Bitcoin com
  fonte/timestamp. 108/108 backend, 36/36 mobile, 44/44 frontend. APK/AAB
  `0.8.0` (versionCode 8), fontes embutidas e cold start corrigido. Evidências
  em `docs/evidence/m10/`.
- **M11:** mobile integrado ao repositório principal (`mobile/`), paridade
  website ↔ Android documentada em `docs/mobile/FEATURE_PARITY.md`, 8 vídeos
  públicos reais do Módulo 01 reproduzindo via `video_assets.external_url`,
  retomada de posição, avatar nativo e links legais. 111/111 backend, 36/36
  mobile, 44/44 frontend. APK/AAB `0.9.0` (versionCode 9). Google login e push
  seguem bloqueados por credenciais externas.

Não executado:

- instalação/teste em smartphone ARM64 físico; entrega real de push (sem
  Firebase/EAS); câmera (não há funcionalidade que a use).
- O onboarding, a estimativa, o dashboard e o gate de quiz foram validados
  autenticados em produção. A conclusão de vídeo/quiz ainda depende de uma aula
  com vídeo publicado (a aula 1 está em preparação) e do dispositivo físico.
- Login Google nativo não foi implementado (falta OAuth client Android e
  configuração externa).

Limitações adicionais: cold start sem rede pode exigir novo login (não há cache
offline persistido); a validação de vídeo usou um MP4 local de 60 s em Supabase
Storage real, não mídia editorial final; as confirmações destrutivas usam
`Alert` nativo, sem equivalente no preview web.

O mock em `tools/mock-api.mjs` é apenas para UI offline e **não** é evidência de
integração. Os testes reais usam o backend Docker em `localhost:8081`.

## Próximos passos

1. Validar em dispositivo físico ARM, incluindo SecureStore, player, ciclo de
   vida, push e deep links; gerar AAB assinado só quando houver keystore de
   release.
2. Profiling de inicialização/listas em Android intermediário; medir antes de
   adicionar FlashList/MMKV.
3. E2E Maestro/Detox da jornada login → aula → quiz → dashboard.
4. Cache offline persistido, se virar requisito de produto.
5. Compartilhamento de contratos via OpenAPI/pacote comum quando o mobile
   estabilizar; hoje os tipos são cópia controlada do web.

## Agentes

O trabalho mobile reutiliza os agentes existentes de Frontend/Arquitetura/
Qualidade (36, 37, 39, 40, 41, 44, 45, 53, 54, 57, 68) e a skill
`.claude/skills/invest-facil-mobile/SKILL.md`. Não foi criado orquestrador
paralelo; o contexto e as decisões ficam em `mobile/docs/MOBILE_MEMORY.md`.
