# M12 — Google OAuth e push: estado e ação humana

**Data:** 29/11/2026
**Status:** web OAuth chega ao Google; login completo não executado (sem credencial
de teste). Android nativo e push remoto continuam **não configurados**.

## 1. Google OAuth (website)

### O que existe no código

- Backend: `POST /api/v1/auth/google` valida o ID token do Google
  (`GoogleTokenVerifier`) e cria/entra na conta.
- Website: botão “Fazer Login com o Google” em `/entrar`, usando Google
  Identity Services.
- Client ID padrão público em `frontend/components/google-signin.tsx` e
  `backend/src/main/resources/application.yml`:
  `13778080906-ijof2kbic70817sngcs783ga24b7pgqf.apps.googleusercontent.com`.
- O ID token precisa ter `aud` igual ao client ID, `iss` do Google,
  `email_verified=true` e não estar expirado.

### Teste realizado

Em 29/11/2026, no website de produção:

1. abrir `https://invest-facil-beige.vercel.app/entrar`;
2. clicar em “Fazer Login com o Google”;
3. o popup abriu `accounts.google.com` com os parâmetros do GIS e o formulário
   “Fazer login nas Contas do Google”, **sem erro de client/origin**.

Isso confirma que o client ID é aceito e que a origem de produção está
autorizada. **Não** foi possível concluir o login: não havia credencial Google
de teste e não foi criada conta.

### Ação humana para concluir

1. Entrar no Google Cloud Console com a conta proprietária do projeto.
2. Em **APIs & Services → OAuth consent screen**, conferir:
   - nome do app, e-mail de suporte;
   - links de privacidade e termos;
   - escopos `openid`, `email`, `profile`;
   - status (Testing/In production) e usuários de teste.
3. Em **Credentials → OAuth client ID (Web application)**, confirmar:
   - Authorized JavaScript origins:
     `https://invest-facil-beige.vercel.app` e `http://localhost:3000`
     (se necessário para desenvolvimento);
   - nenhum client secret é usado no fluxo GIS.
4. Confirmar que o client ID acima pertence a esse projeto; se não, definir
   `GOOGLE_CLIENT_ID` no Render e `NEXT_PUBLIC_GOOGLE_CLIENT_ID` na Vercel.
5. Fazer um login real com conta Google de teste e conferir:
   - criação/entrada na conta;
   - e-mail verificado;
   - sessão e logout;
   - exclusão de conta depois do teste.
6. Não publicar o app com promessa de “login Google” no Android: o app mobile
   não implementa Google Sign-In.

### Android nativo (fora do 1.0.0)

O mobile não tem `expo-auth-session`/Google Sign-In; usa e-mail e senha. Para
adicionar no futuro:

1. criar OAuth client **Android** com package `br.com.investfacil.app` e SHA-1
   `2C:CC:4A:41:7D:E9:11:80:2A:83:72:0F:7F:8F:7A:4E:1F:78:BD:01`;
2. adicionar a dependência e o fluxo de ID token;
3. enviar o credential ao mesmo `POST /api/v1/auth/google`;
4. testar em aparelho físico e revisar Data Safety.

## 2. Push remoto

### O que existe no código

- Mobile: `expo-notifications`; tenta Expo Push Token com `EAS_PROJECT_ID` e,
  se falhar, token nativo FCM. Sem projeto, retorna indisponível sem quebrar o
  app.
- Backend: `FcmPushSender` usa FCM HTTP v1 com service account **somente por
  ambiente** (`FCM_PROJECT_ID`, `FCM_SERVICE_ACCOUNT_JSON`); Expo push também
  é suportado.
- Não há `google-services.json`, projeto EAS logado, Firebase CLI instalado ou
  service account no Render. `npx eas-cli whoami` → `Not logged in`.

### Ação humana para habilitar

1. Criar/escolher projeto no Firebase.
2. Adicionar app Android `br.com.investfacil.app` com SHA-1
   `2C:CC:4A:41:7D:E9:11:80:2A:83:72:0F:7F:8F:7A:4E:1F:78:BD:01` e SHA-256
   `80:F0:...:FA:55`.
3. Baixar `google-services.json` e colocá-lo em `mobile/` **apenas no ambiente
   de build** (não commitar se o repositório for público; o arquivo não contém
   private key, mas identifica o projeto).
4. Criar projeto EAS (`eas init`) e definir `EAS_PROJECT_ID` no build.
5. Criar service account com permissão de Firebase Cloud Messaging e copiar o
   JSON para `FCM_SERVICE_ACCOUNT_JSON` no Render; definir `FCM_PROJECT_ID`.
6. Rebuild do AAB (o plugin `expo-notifications` já está configurado).
7. Testar em aparelho físico: permissão, token, envio, recebimento e remoção do
   token no logout/exclusão.
8. Só então declarar “Device or other IDs” no Data Safety e revisar a política.

### O que não fazer

- Não colocar service account, private key ou client secret no APK/AAB,
  no Git ou em mensagem.
- Não declarar push pronto enquanto o token não for registrado e uma mensagem
  real não for recebida.
- Não usar AVD como evidência de push: o Google Play Services do AVD pode
  receber, mas o requisito é aparelho físico.
