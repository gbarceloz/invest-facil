# Evidências M05 — produção, domínio e ativos reais

**Data:** 28/11/2026
**Worktree:** `C:\Users\gabri\.local\share\opencode\worktree\8c6beb\lucky-otter`
**Backend de produção:** `https://invest-facil.onrender.com`
**Frontend oficial:** `https://invest-facil-beige.vercel.app`
**AVD:** `InvestFacil_Android` (Android 16, x86_64)

## 1. Resultado

| Item | Estado encontrado | Ação M05 | Resultado |
|---|---|---|---|
| Health do backend | 404 no host errado `investfacil-api.onrender.com` | descoberto o serviço real `invest-facil.onrender.com` | `/actuator/health` **200 UP**; não era problema de rota |
| APIs de produção | precisavam de verificação | chamadas reais | `/api/v1/content/categories` 200; lesson 200; protegidas 401; `/v3/api-docs` 200 |
| Versão do backend | diagnóstico inicial dizia “anterior à M02/M04” | nova auditoria do OpenAPI em 28/11 | 41 rotas na M05; após o deploy M06, 50 rotas com `/auth/mobile/*` e `/notifications/*` |
| Onboarding em produção | endpoint público | `POST /onboarding/estimate` com respostas reais do app | **200** com score 60, faixa `ORGANIZANDO`, recomendação e fatores; payload do mobile valida no contrato real |
| Login mobile em produção | endpoint mobile ausente | fallback para `/auth/login` legado quando 401 “Autenticação necessária” | app M05 no AVD recebeu `E-mail ou senha inválidos` do backend real; depois o Render entrou em cold start (503) e o app mostrou erro de conexão |
| Domínio oficial | não documentado no worktree antigo | descoberto no GitHub (`homepage`) | `https://invest-facil-beige.vercel.app` |
| Fallback web | — | testado | `/`, `/entrar` e `/app/aprender/aula/...` retornam 200 |
| `assetlinks.json` | não publicado na M05 | publicado na M06 | remoto **200** e domínio `verified` no Android |
| App Links | configurados no código | AAB/APK M05 com host e pathPrefix reais | publicado em M06; `pm get-app-links` = `verified` e links abertos no app |
| Push real | sem Firebase/EAS | infra local M04 preservada | sem CLI/token/conta; entrega real pendente |
| Vídeo remoto | bucket real público do projeto de vídeo | auditoria read-only | há MP4s reais no bucket `module01-videos`; produção não tem `video_assets`; URL assinada remota sem service key |
| Configuração de release | host de API errado | corrigido para `https://invest-facil.onrender.com`; App Link host oficial | artefatos M05 gerados |
| Build final | M04 desatualizado | APK ARM64, universal e AAB | todos assinados, 16 KB aligned; hashes abaixo |

Screenshots: `onboarding-1.png`, `dashboard-m05.png`,
`dashboard-health-m05.png`, `aula-m05.png`, `final-login-producao.png` e
`producao-login-erro.png` — onboarding, dashboard com saúde financeira, aula com
fichas/gate de vídeo e login no backend real.

## 2. Backend/Render

- O host correto foi descoberto por DNS/HTTP e confirmado por `X-Render-Origin-Server: Render`.
- Health: **200** `{"status":"UP","groups":["liveness","readiness"]}` após nova
  tentativa; o primeiro request desta sessão retornou **503** durante o cold
  start do Render free. O app exibiu erro de conexão, não credencial inválida.
- OpenAPI: `v1`, 41 caminhos na M05. A versão em produção continha
  `/api/v1/onboarding/estimate`, `/api/v1/onboarding/me`,
  `/api/v1/progress/lessons/{lessonId}/video` e `/api/v1/auth/google`; após o
  deploy M06, passou a 50 caminhos com `/auth/mobile/*` e `/notifications/*`.
- `POST /api/v1/onboarding/estimate` foi chamado sem autenticação com o mesmo
  payload do mobile e respondeu **200**: score 60, faixa “Organizando”,
  oportunidade “Montar sua reserva”, fatores de reserva/dívida/poupança/despesas.
  Um segundo payload com valores monetários `null` e `PREFER_NOT` respondeu
  **200** com `score=null` e faixa `SEM_DADOS`, confirmando os campos opcionais.
  Isso valida o contrato do onboarding contra a produção, sem persistir dados.
- `POST /api/v1/auth/mobile/login` responde 401 “Autenticação necessária”
  (rota não existe); `POST /api/v1/auth/login` responde 401
  “E-mail ou senha inválidos” para credenciais inválidas.
- O app M05 inclui fallback explícito para o endpoint legado nesse caso. Teste
  no AVD: login com credenciais inválidas exibiu a mensagem do backend real,
  confirmando conectividade e fallback (sem usar conta real).
- Ainda falta deploy dos endpoints mobile de sessão e de notificações. A V8 de
  push do worktree conflita com a numeração de migrations já usada em produção;
  renumerar antes de publicar.

## 3. Vercel/domínio/assetlinks

- Domínio oficial encontrado no `homepage` do repositório:
  `https://invest-facil-beige.vercel.app`.
- `/` → 200; `/entrar` → 200; `/app/aprender/aula/por-que-educacao-financeira`
  → 200; `/api/v1/content/categories` → 200 (proxy Render funciona).
- `assetlinks.json`: **200**, JSON válido, `application/json`, sem
  autenticação/redirecionamento; domínio `verified` no Android.
- `frontend/public/.well-known/assetlinks.json` publicado com package
  `br.com.investfacil.app` e fingerprint de upload
  `80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`.
- O AAB/APK M05 final inclui intent-filter `autoVerify` para
  `invest-facil-beige.vercel.app` com os pathPrefixes do site, incluindo
  `/comecar`; o build intermediário sem prebuild não os tinha e foi refeito.
- `adb shell pm get-app-links br.com.investfacil.app` agora mostra
  `Domain verification state: verified`; o assetlinks foi publicado em M06 e os
  links `/comecar`, aula e quiz abriram o app.

## 4. Firebase/EAS/push

- `firebase`, `eas`, `expo` CLIs ausentes; nenhum token/configuração em
  `~/.firebase`, `~/.config/configstore` ou variáveis de ambiente.
- Não há `google-services.json`, `EAS_PROJECT_ID`, `FCM_PROJECT_ID` ou service
  account. Não foi possível criar projeto Firebase sem conta/credencial.
- Backend de produção nem expõe os endpoints de notificações (versão antiga).
- A infraestrutura M04 (V8, endpoints, fila, Expo/FCM, canais, permissão
  contextual) permanece implementada e testada localmente.
- Entrega real de push: **bloqueada** por conta Firebase/EAS e deploy do
  backend. Nenhuma credencial foi inventada ou colocada no app.

## 5. Storage/vídeos reais

- Projeto Supabase real: `https://asxtzihbzwofbcxeoevv.supabase.co`.
- Bucket `module01-videos` contém MP4s reais produzidos pelo projeto de vídeo,
  por exemplo `module-01/o-que-e-dinheiro-v10.mp4` (13.295.736 B, `video/mp4`,
  `Accept-Ranges: bytes`, HTTP 200).
- O backend de produção não tem registros em `investfacil.video_assets` e o
  endpoint de vídeo retorna 404 para as aulas consultadas; portanto o app não
  recebe URL assinada remota.
- O bucket é público (`module01-videos`), não o bucket privado `videos` usado
  pelo pipeline de URL assinada. Não alterei o bucket nem o projeto de vídeo.
- A service role key do Supabase não está disponível nesta sessão; sem ela não
  é possível gerar/validar URL assinada remota. A validação de URL assinada,
  expiração e renovação segue a evidência local da M04 (Supabase Storage real
  local, TTL curto, 200 → inválida, renovação no player).
- Não usei o MP4 público como substituto de mídia assinada.

## 6. Build final M05

Configuração:
`EXPO_PUBLIC_APP_ENV=production`,
`EXPO_PUBLIC_API_URL=https://invest-facil.onrender.com`,
`APP_LINK_HOST=invest-facil-beige.vercel.app`.
O `npx expo prebuild --platform android --no-install` foi executado **com**
`APP_LINK_HOST` antes do build. Um build intermediário sem prebuild perdeu os
filtros HTTPS (o plugin só os injeta no prebuild); os artefatos finais foram
refeitos e verificados com `autoVerify`, host oficial e pathPrefixes, incluindo
`/comecar`.

| Artefato | Tamanho | SHA-256 | ABI |
|---|---:|---|---|
| `mobile/artifacts/investfacil-m05-arm64-release.apk` | 34.451.021 B | `87FFDF5A0BA4DFC7657FA49FD5B3525757651EB9BE1787F3A6115F7DFCD9A209` | `arm64-v8a` |
| `mobile/artifacts/investfacil-m05-universal-release.apk` | 58.982.662 B | `217254666F5D3F0658BB62BCDFB93967B92AFACF7BEC470720E2FE161A3FC62A` | `arm64-v8a` + `x86_64` |
| `mobile/artifacts/investfacil-m05-release.aab` | 41.591.710 B | `3DB5C4FCBA30DE2842D7060E14C8E4C998EE4EFA8D3E4E2187F7E790AE1A7F01` | `arm64-v8a` + `x86_64` |

- `versionName=0.4.0`, `versionCode=4`, `targetSdk=36`, `minSdk=24`.
- Certificado de upload `CN=Invest Facil`; fingerprint
  `80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`.
- `zipalign -c -P 16`: **Verification successful**.
- Manifest: `autoVerify` + host oficial + pathPrefixes; sem cleartext e sem
  `application-debuggable`.
- Bundle de produção contém `invest-facil.onrender.com`; não contém o host
  errado `investfacil-api.onrender.com`.

## 7. Performance M05 (emulador x86_64, release)

- Cold start do APK universal M05 inicial: **958 ms** (`am start -W`).
- Build final com App Links: **1.987 ms** no primeiro launch após instalar
  (`TotalTime`), sem crash; um launch anterior com o AVD sob carga mostrou o
  diálogo “System UI isn’t responding” e abriu normalmente após “Wait”.
- PSS após 5 s na tela de login: **93.406 KB**; RSS 232.360 KB (medição anterior;
  o build final não foi reprofilado).
- A M04 havia medido 1.181–1.265 ms e PSS 82–121 MB; a diferença é ruído de
  emulador/WHPX. Não é métrica de smartphone físico.

## 8. Testes

- Mobile TypeScript: passou.
- Mobile Jest: **35/35 em 7 suítes**; inclui fallback 401 do backend antigo e
  regras de liberação de quiz/fichas (`videoWatched`, 0 fichas, retry).
- Backend Maven (M04, código atual): **65/65**.
- Frontend Vitest: **12/12**.
- Produção real: health UP após cold start, categories/lesson/OpenAPI 200,
  onboarding estimate 200, auth 401 esperado, login mobile ausente confirmado,
  fallback legado validado no AVD.
- App Links: publicados e `verified` no Android desde 28/11 (M06).
- Instalação M05 no AVD: OK; login inválido retornou erro do backend real e uma
  tentativa posterior mostrou erro de conexão durante o 503 de cold start.

## 9. Sincronização com o website (26–28/11/2026)

Mudanças relevantes identificadas em `origin/main` desde o worktree:

- onboarding conversacional (`/comecar`), perfil financeiro e dashboard
  personalizado;
- login/cadastro com Google;
- fichas de quiz, sequência/streak e progresso de vídeo no backend;
- novos vídeos reais do Módulo 01 e sincronização de assets;
- novas páginas/landing, motion/scroll reveal, header e refinamentos de copy;
- migrations V8–V12 (a V8 do main conflita com a V8 de push do worktree mobile;
  é necessário renumerar antes de integrar/deployar).

Implementado no mobile nesta continuação:

- fluxo nativo `/comecar` com objetivos, situação, valores, reserva, dívidas,
  aprendizado, gatilhos, rotina, estimativa e salvamento do onboarding;
- gate de onboarding no root layout (com bypass para backend antigo 404);
- card de saúde financeira no dashboard quando o perfil existe;
- registro de vídeo assistido (`POST /progress/lessons/{id}/video`) ao terminar
  o player, com retry sem reassistir e exibição de fichas;
- gate de quiz alinhado ao website: vídeo assistido, fichas > 0, bloqueio por
  `NO_FICHAS`, nova tentativa só com saldo e conclusão automática do quiz;
- conclusão manual só quando vídeo + quiz já foram cumpridos; no backend antigo
  o caminho legado continua disponível;
- tipos para fichas, `videoWatched`, `quizPassed`, `canStartQuiz`, resultado de
  vídeo e campos novos de `QuizResult`;
- fallback de autenticação para backend antigo (mobile 401 → web login).

Ainda não adaptado:

- login Google nativo: exige OAuth client Android e configuração externa;
- motion/scroll reveal e landing são específicos da experiência web;
- o mobile ainda não tem uma tela dedicada de histórico de streak/fichas além
  dos indicadores existentes;
- o onboarding e o fluxo vídeo → quiz já existem no backend de produção, mas a
  validação autenticada ponta a ponta depende de conta de teste e/ou do
  dispositivo físico; nenhuma conta de produção foi criada nesta sessão;
- os endpoints mobile de sessão e de notificações continuam ausentes em
  produção; o app usa o fallback legado de login.

### Dispositivo físico

`adb devices -l` permaneceu vazio e o Windows não enumerou nenhum dispositivo
Android/MTP; apenas teclados/mouse USB aparecem no PnP. O celular não chegou ao
ADB nesta sessão. `scrcpy 5.0.1` foi instalado via winget, mas não há dispositivo
para espelhar. A validação visual foi feita no AVD; a validação no aparelho
físico depende de o celular aparecer como `device` no ADB.

### Validação autenticada em produção (28/11/2026)

Foi criada uma conta de teste descartável na produção (sem credenciais
versionadas) para validar o fluxo autenticado no APK final:

- login legado com a conta de teste: **OK**;
- gate de onboarding: usuário sem perfil foi levado a `/comecar`;
- onboarding etapa 1 capturado em `onboarding-1.png`;
- `PUT /onboarding/me` respondeu `completed=true`, faixa `ORGANIZANDO`, score 60;
- dashboard exibiu o card **SEU PERFIL FINANCEIRO** com score 60 e recomendação
  (`dashboard-m05.png`, `dashboard-health-m05.png`);
- aula 1 exibiu o gate “Assista ao vídeo para liberar o quiz”, 3 fichas e a
  mensagem de vídeo em preparação (`aula-m05.png`), confirmando a regra nova no
  aparelho;
- a aula 1 não tem vídeo publicado na produção, então o quiz não pôde ser
  concluído nessa conta; a submissão autenticada do quiz continua pendente de
  uma aula com vídeo publicado.

O `scrcpy` foi aberto com o AVD para inspeção visual ao vivo. Nenhuma conta
existente foi alterada; a conta demo criada é isolada e pode ser removida pelo
proprietário se desejado.

## 10. Ações humanas inevitáveis

1. **Render:** fazer deploy dos endpoints mobile de sessão e de notificações
   (o onboarding e o progresso de vídeo já estão no ar); renumerar a V8 de push
   antes de publicar e configurar envs sem expor secrets.
2. **Vercel:** `assetlinks.json` publicado e App Links verificados em M06.
3. **Firebase/EAS:** criar/reutilizar projeto, `google-services.json`,
   `EAS_PROJECT_ID`, `FCM_PROJECT_ID` e service account; testar entrega real.
4. **Supabase Storage:** configurar bucket privado `videos` + service role key
   no backend e registrar os vídeos reais, sem interferir no projeto de vídeo.
5. **Hardware:** validar o APK ARM64 em smartphone físico; habilitar depuração
   USB, aceitar a chave RSA e usar modo de transferência de arquivos/MTP.
6. **Conta de teste:** autorizar uma conta descartável ou fornecer credenciais
   de teste para validar onboarding, vídeo, fichas e quiz autenticados em
   produção sem criar dados permanentes por conta própria.
