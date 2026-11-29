# Memória operacional — mobile

> Documento de contexto para agentes que trabalharem em `mobile/`.
> Não substitui `docs/architecture/mobile-app.md` nem o `CLAUDE.md`.
> Última atualização: 29/11/2026 (M10 - paper trading, renda fixa revisada e
> APK 0.8.0).

## 1. Contexto geral do Invest Fácil

- Educação financeira para o Brasil, Hack Brasil 2026.
- Site Next.js + backend Spring Boot no mesmo repositório.
- Sem execução de ordens, custódia, carteira simulada ou recomendação.
- Conteúdo seed tem 8 categorias, 19 aulas e quizzes; XP é append-only.
- Fonte de verdade do estado: código + `docs/AUDITORIA_GERAL.md` e
  `docs/PROGRESSO_GERAL.md` (quando atualizados).

## 2. Contexto mobile

- App em `mobile/`, Expo SDK 58, RN 0.88, React 19.3, TypeScript.
- Expo Router com `src/app`; tabs `(tabs)` e auth `(auth)`.
- TanStack Query para servidor, Zustand para sessão, SecureStore para tokens.
- Identidade: fundo `#090909`, acento `#FACC15`, Plus Jakarta Sans, cards
  `#111111`, bordas brancas 8%, eyebrows em caixa alta.
- Sem WebView. Web export é apenas validação local.
- M01 entregue: fundação, login/MFA, cadastro/verificação, dashboard, mapa,
  módulo, aula/vídeo/conclusão, progresso, perfil/sessões.
- M02 entregue: quiz, biblioteca/artigos, Bitcoin com gráfico, simulador com
  cenários, edição de nome, MFA completo, troca de senha, reset por token,
  endpoints mobile de sessão e sincronização real site ↔ backend ↔ app.
- M03 entregue: SDK/AVD Android, build debug e release standalone, instalação no
  emulador, login real, persistência SecureStore após force-stop, vídeo nativo,
  aula + quiz e sincronização 490 XP com API/site.
- M04 entregue: ABIs `arm64-v8a`/`x86_64`, AAB e APK assinados com upload key,
  URL HTTPS de produção fail-closed, deep links com retomada pós-login,
  infraestrutura de push (V8 + Expo/FCM), mídia assinada real com expiração e
  renovação, permissões de release reduzidas.
- M05 implementado: descoberta dos hosts reais, fallback de login legado,
  onboarding conversacional nativo (`/comecar`), card de saúde financeira no
  dashboard, registro de vídeo assistido, gate de quiz por vídeo/fichas,
  bloqueio `NO_FICHAS`, retry de registro de vídeo e conclusão derivada de
  vídeo + quiz. Testes mobile: 35/35 em 7 suítes.
- Produção (28/11): o backend expõe onboarding, progresso de vídeo,
  `auth/google`, fichas/streak, `/auth/mobile/*` e `/notifications/*`.
  `/onboarding/estimate` respondeu 200; login mobile, refresh/reuso,
  dispositivo e preferências também foram validados (M06).
- Pendente externo: Firebase/EAS para push real, Supabase/vídeo privado,
  smartphone ARM64 físico, mídia editorial e backup da keystore.
- M07 (28/11): exclusão de conta LGPD no backend/mobile, anonimização e
  revogação de sessões/dispositivos; página `/privacidade`; migration V15;
  APK/AAB 0.5.0; dashboard com meta de reserva/poupança. Produção: exclusão 204,
  relogin 401, token antigo 401. 86/86 backend e 36/36 mobile.
- M08 (29/11): metas financeiras persistentes (V16), CRUD, aportes/retiradas,
  pausa/conclusão, histórico, projeção e resumo; website `/app/metas` e mobile
  `/metas` sincronizados. Produção: meta 50% (R$ 500/1.000). 93/93 backend,
  36/36 mobile, 43/43 frontend. APK/AAB 0.6.0.
- M09 (29/11): simulador de renda fixa/CDI/Selic com tributação estimada,
  inflação, custos e premissas; website `/app/renda-fixa` e mobile
  `/renda-fixa`. Produção: CDI R$ 1.120 e CDB líquido R$ 1.086; OpenAPI 55.
  97/97 backend, 36/36 mobile, 43/43 frontend. APK/AAB 0.7.0.
- M10 (29/11): paper trading persistente (V17) com carteira, compra/venda,
  preço médio, realizado/não realizado, ledger idempotente, bloqueio de
  cotação desatualizada, reset com histórico e série de patrimônio; website
  `/app/paper` e mobile `/paper`. Renda fixa revisada: prazo em dias corridos,
  IR por aporte, IOF regressivo e regra própria da poupança. Fallback de
  cotação BRL (Mercado Bitcoin) com fonte/timestamp. Correções de abertura a
  frio (Stack montado antes do splash, fontes embutidas) e nome do app.
  0.8.0.
- M11 (29/11): `mobile/` versionado no repositório principal; catálogo dos 8
  vídeos públicos do Módulo 01 registrado em `video_assets.external_url`
  (`PublicVideoSeeder`), player `expo-video` reproduzindo com retomada de
  posição; avatar nativo via `expo-image-picker`; links de termos/privacidade.
  Paridade em `docs/mobile/FEATURE_PARITY.md`. 0.9.0.
- Vídeo privado segue bloqueado: o MP4 real existe no bucket público, mas
  `video_assets`/service role privada não estão disponíveis.
- M06 (28/11): `assetlinks.json` publicado em produção e App Links `verified`;
  backend com `/auth/mobile/*`, `/notifications/*`, push FCM/Expo e migration V14
  publicado no Render (OpenAPI 50 paths, 85/85 testes Maven). Login mobile,
  refresh/reuso, dispositivo e preferências validados em produção. Onboarding,
  dashboard, aula e gate de quiz validados com conta demo. Celular físico ainda
  não enumerado; Firebase/EAS e Supabase seguem sem autenticação disponível.

## 3. Decisões arquiteturais

1. `mobile/` isolado; site/back/deploy fora do escopo, exceto endpoints mobile
   aditivos aprovados pela missão.
2. Expo Router em vez de router manual; sem pasta `navigation/`.
3. Access token só em memória; refresh no SecureStore via endpoints mobile
   (`/auth/mobile/login|refresh|mfa/verify`). Cookie é fallback legado.
4. Um único refresh concorrente; 401 renova e repete uma vez.
5. Tipos da API copiados do web nesta fase; sem pacote compartilhado prematuro.
6. Markdown próprio (`MarkdownLite`) porque o seed não usa tabelas/código/HTML.
7. Sem FlashList/MMKV enquanto as listas forem pequenas.
8. `expo-video` renova a URL antes de `expiresAt` (ou 45 min sem expiração),
   tenta uma vez em erro do player e preserva a posição.
9. Refetch de progresso/gamificação a cada 60 s e ao voltar ao foreground; sem
   WebSocket/realtime porque o backend não oferece.
10. Web export e mock API são ferramentas de validação, não produto.
11. `EXPO_PUBLIC_APP_ENV` fora de development exige `EXPO_PUBLIC_API_URL` HTTPS;
    não há fallback para localhost/IP/HTTP em staging/produção.
12. Deep links usam lista fechada de rotas; se não houver sessão, o destino é
    preservado e retomado depois do login/MFA.
13. Push é opcional e depende de Firebase/EAS; permissão só é pedida na tela de
    preferências, nunca no primeiro launch.
14. Release assina com upload keystore fora do repo; sem keystore o build falha
    (opt-in explícito apenas para artefato local de teste).
15. As regras de fichas/quiz são as mesmas do website: 0 fichas bloqueia nova
    tentativa; vídeo assistido é pré-requisito; `canStartQuiz` sozinho significa
    apenas `fichas > 0`, então o app combina os dois campos. Backend antigo
    (campos ausentes) usa o caminho legado e a autorização final do submit.
16. No backend novo a conclusão é derivada: vídeo + quiz aprovado. Não marcar
    aula manualmente antes disso; o endpoint legado responde
    `409 LESSON_NOT_READY`. O quiz aprovado conclui a aula no servidor.
17. O gate de onboarding só redireciona com perfil incompleto; 404/401 de
    backend antigo liberam o app para não criar uma tela sem saída.
18. Render free pode responder 503 no primeiro request após dormir. O app não
    simula sucesso; mostra erro de conexão e permite nova tentativa.

## 4. Decisões pendentes

- Validação de SecureStore, player nativo e safe areas em dispositivo físico
  ARM (o emulador x86_64 já foi validado; o celular ainda não apareceu no ADB).
- Validação ponta a ponta de onboarding, vídeo, fichas e quiz em produção
  autenticada (depende de conta de teste e/ou dispositivo físico; o endpoint
  público de estimativa já foi validado).
- Push notifications e deep links de verificação/reset no app.
- Login Google nativo (OAuth client Android).
- Tela dedicada de histórico de streak/fichas, se virar requisito de produto.
- Assinatura de release com keystore própria e AAB para loja.
- Extração de contratos via OpenAPI ou pacote comum.
- Package/bundle IDs definitivos (`br.com.investfacil.app` é provisório).
- Deep link de verificação/reset: o backend ainda envia link para o site.
- Se o web build será mantido como alvo de teste ou removido.
- Cache offline (MMKV/AsyncStorage), prefetch e profiling em hardware real.

## 5. Erros e correções registrados

| Sintoma | Causa | Correção |
|---|---|---|
| `baseUrl` deprecated no TS 6 | template Expo/TS 6 | removido `baseUrl`; `paths` relativo ao tsconfig |
| `StatusBar backgroundColor` inválido | Expo SDK 58 | removido; `style="light"` |
| `allowsFullscreen` inválido no VideoView | API mudou | removido; controles nativos |
| `StyleSheet.absoluteFillObject` ausente | RN 0.88 | posições absolutas explícitas |
| ref de `TextInput` incompatível | RN 0.88 | `React.ComponentRef<typeof TextInput>` |
| Jest globals não reconhecidos | TS 6/types | `"types": ["jest"]` e `globalThis` |
| 14 fontes no bundle | import do índice do pacote | imports por subpasta (5 pesos) |
| Tela em branco no preview | transição de tab ainda em andamento | aguardar e tirar novo screenshot; não é bug de layout |
| `Alert.alert` sem efeito no web | RNW não implementa confirmação | usar nativo; se web virar alvo, modal próprio |
| Site 403 ao rodar em `:3001` | CORS do backend só permite `:3000` | rodar site/preview na origem permitida |
| Código TOTP “já utilizado” | contador monotônico, não apenas igualdade | testar com contadores crescentes (T-1, T, T+1) |
| Preview web desloga com duas abas | rotação de refresh compartilhada no localStorage | usar uma aba ou limpar storage; nativo é instância única |
| Screenshot branco | captura antes do primeiro paint do iframe | repetir após um roundtrip de avaliação |
| CMake/Ninja `mkdir ... No such file or directory` | caminho de objeto > 260 no Windows 10 sem long paths | build em cópia curta (`C:\IFM`) + `buildStagingDirectory` curto |
| Metro `Cannot find module ...\2g\dist\2g.js` | cópia com `robocopy /XD dist` removeu `dist` de pacotes | ressincronizar `node_modules` sem excluir `dist` |
| Vídeo 403 no player | URL demo do bucket Google indisponível neste ambiente | usar MP4 público alternativo via `VIDEO_DEMO_URL` |
| Splash parado por ~40 s no primeiro launch | Metro compilando 3.677 módulos | aguardar o bundle; não é travamento nativo |
| “Conclua a aula primeiro” bloqueava o quiz após o vídeo | regra antiga `!completed` no app; o website passou a liberar por vídeo/fichas | helper `canStartQuiz` compartilhado entre aula e quiz |
| `409 LESSON_NOT_READY` ao concluir | backend novo exige vídeo + quiz aprovado | quiz conclui automaticamente; “Registrar conclusão” só após os dois |
| Botão “Vídeo obrigatório” travado no backend antigo | POST de vídeo 404 e estado local nunca era marcado | marcar vídeo local no `playToEnd`; não chamar `/video` no backend legado |
| Login no AVD com erro de conexão | Render em cold start respondeu 503 | health voltou a 200; usuário deve repetir; não mascarar como credencial inválida |
| Registro de vídeo falhou após assistir | rede/timeout no POST | estado com botão "Registrar vídeo assistido" reutiliza posição/duração |
| App Links 404/não verificados | assetlinks nunca publicado | commit em `main`; URL 200; `pm get-app-links` = `verified` |
| Manifest final sem host/pathPrefix | build sem `expo prebuild` com `APP_LINK_HOST` | refazer prebuild antes de gerar APK/AAB |
| Migration de push colidia com V8 do main | V8 já usada por streak/lives | renumerada para V14, sem renomear migration aplicada |
| Guard acusava tabelas/policies inesperadas | lista estática de tabelas V6/V8/V11 | adicionadas as 3 tabelas de push e testes 28/81/14 |
| Celular físico não aparece | nenhum dispositivo USB/ADB no Windows | trocar cabo/porta, ativar MTP e aceitar RSA; não é problema de scrcpy |
| Exclusão de conta retornava 409 | trigger V6 bloqueia troca de e-mail | V15 permite apenas transição para e-mail `deleted+…@anon.invalid` |
| Onboarding scrub violava CHECK | arrays `goals`/`studyDays` não podem ser vazios | usar valores neutros válidos (`ORGANIZE`, `MON`, `NONE`) |
| Botão de exclusão ficava ilegível | opacidade 0.45 no disabled | aumentada para 0.62 |

## 6. Aprendizados

- O backend já aceita `X-Refresh-Token` no header (`RefreshCookieService.read`),
  mas só devolve o token no corpo com `EXPOSE_DEV_TOKENS=true` (dev).
- O site usa cookie first-party via rewrite do Next; o mobile não tem esse proxy.
- `expo export --platform android` valida Metro/Hermes sem Android SDK, mas não
  valida build nativo, splash, permissões, player ou cookie jar.
- O seed de conteúdo usa markdown simples; um renderer de 150 linhas basta e evita
  dependência antiga.
- O preview web em iframe 390×844 é útil para validar layout mobile; transições
  podem deixar o primeiro screenshot vazio.
- O `Alert.alert` nativo funciona em Android/iOS, mas não no preview web.
- Endpoints mobile com refresh no corpo resolvem a persistência sem depender do
  cookie jar; a rotação/reuso foi validada com backend real.
- XP de aula é 50 e de quiz é 30 (somente na primeira aprovação), além de
  conquistas; não hardcodar 100.
- O backend real e o site podem ser validados juntos: mesma conta, mesmo XP,
  mesmas conquistas e mesma próxima aula.
- O build nativo exige caminho curto no Windows 10 sem long paths; `subst` não
  resolve porque CMake/Ninja usam o caminho real. Copiar para `C:\IFM` resolveu.
- `buildStagingDirectory` no módulo `app` reduz o caminho dos objetos CMake e
  evita o estouro de 260 caracteres.
- Debug APK depende do Metro; release com `bundleReleaseJsAndAssets` embutiu o
  bundle e abriu sem Metro, mas precisa de HTTP cleartext para o backend local.
- O emulador acessa o host em `10.0.2.2`; API em `8081`, site em `3000` e Metro
  em `8083` convivem sem conflito.
- Force-stop + `am start` preservou a sessão no SecureStore e reabriu direto no
  dashboard; o primeiro launch após limpar dados ainda passa pelo login.
- Vídeo demo do Google retornou 403; um MP4 público de 10 s validou o player
  nativo e o ciclo play/pause/duração.
- O fluxo do website mudou para vídeo → quiz → conclusão automática. O endpoint
  antigo de conclusão continua existindo, mas agora é apenas compatibilidade e
  exige vídeo + quiz; não usar como atalho.
- `canStartQuiz` do backend significa `fichas > 0`; não confundir com “vídeo
  assistido”. O helper do app aplica as duas regras na ordem do produto.
- Uma reprovação consome ficha de forma atômica e pode retornar `NO_FICHAS`; o
  app precisa tratar esse código, não apenas exibir erro genérico.
- O Render free dorme e pode responder 503 antes de acordar; o health check é
  a forma barata de distinguir cold start de credencial inválida.
- O onboarding novo é público no cálculo (`/onboarding/estimate`) e autenticado
  no salvamento (`PUT /onboarding/me`); o gate não pode bloquear backend antigo.
- App Links só podem ser declarados concluídos após publicar o assetlinks no
  domínio e ver `Domain verification state: verified`; o arquivo no repositório
  não basta.
- O assetlinks é servido pelo `frontend/public/.well-known` na Vercel; um commit
  em `main` publica e o Android revalida com `pm verify-app-links`.
- A migration de push deve continuar depois da V13; a lista
  `DatabaseSecurityGuard.ALL_APP_TABLES` e os testes de contagem de policies
  precisam acompanhar qualquer tabela nova.
- Push real não é o mesmo que endpoint de push: sem Firebase/EAS autenticados e
  sem token FCM no dispositivo, a entrega remota continua bloqueada.
- A conta demo de produção não tem endpoint de exclusão; remoção definitiva
  exige admin/DB. Não criar contas de teste sem plano de limpeza.

## 7. Padrões estabelecidos

- Toda tela protegida usa queries com `enabled` baseado em `status`.
- Erros de API sempre passam por `ApiError`; nunca mostrar stack/URL interna.
- Estados obrigatórios: loading (Skeleton), empty, error com retry e refresh.
- Textos em pt-BR, tom educativo, sem promessa de retorno.
- Áreas de toque mínimas ~40–48 px; tab bar com safe area.
- Cores/espaços/fontes somente via `src/theme/tokens.ts`.
- Aulas concluídas invalidadam `["progress"]` e `["gamification"]`.
- Vídeo assistido invalida `["progress", "lesson", id]` e `["gamification"]`;
  o quiz invalida as mesmas chaves após o submit.
- Regras de quiz/fichas ficam em `features/learning/quiz-gate.ts`, não
  duplicadas nas telas.
- Campos novos do backend são opcionais; a ausência de
  `videoWatched`/`canStartQuiz`/`quizPassed` ativa o caminho legado.
- Logout limpa `queryClient` e volta para `(auth)/entrar`.
- Não colocar segredo em `EXPO_PUBLIC_*`.

## 8. Problemas recorrentes / atenção

- **Android:** SDK em `%LOCALAPPDATA%\Android\Sdk` e AVD
  `InvestFacil_Android`; build em caminho curto por causa do MAX_PATH. Artefatos
  M04/M05 usam a upload key; um release local de teste ainda pode usar keystore
  debug, mas não deve ser promovido.
- **Vídeo/fichas:** URL assinada expira; renovação implementada. O player nativo
  foi validado no emulador com MP4 público, não com mídia assinada real. O
  registro de vídeo pode falhar por rede; guardar posição/duração para retry.
- **Preview web:** confirmações nativas, cookie HttpOnly e múltiplas abas não
  representam o app nativo.
- **Contratos:** se o backend mudar DTOs, atualizar `mobile/src/types/api.ts`.
- **Backend:** Docker Desktop precisa estar ativo; usar `DOCKER_HOST=tcp://127.0.0.1:2375`
  para Testcontainers neste host.
- **Git:** sessão em worktree detached HEAD; não commitar/push sem autorização.
- **Agentes:** não criar orquestrador paralelo; usar a skill mobile e os agentes
  existentes de frontend/qualidade.
