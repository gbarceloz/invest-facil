# Deploy — Invest Fácil

Este runbook descreve o caminho recomendado para publicar o produto sem expor
credenciais e sem quebrar o modelo de segurança do banco.

## 1. Topologia

```
Vercel (Next.js)  --/api rewrite-->  Render (Spring Boot)  -->  Supabase PostgreSQL
                                              |
                                              +--> Supabase Storage (bucket privado "videos")
```

- O frontend chama `/api` no próprio domínio. O rewrite do Next encaminha para
  o Render, então o cookie de refresh continua **first-party** e
  `SameSite=Strict` funciona.
- O backend é a única porta de acesso ao schema `investfacil`.
- PostgREST não expõe o schema (V2 revoga `anon`/`authenticated`).

## 2. Supabase

1. Crie o projeto PostgreSQL (região próxima dos usuários).
2. Anote a conexão **direta** (porta 5432), não apenas o pooler.
3. Execute `docs/supabase/PROVISION_MIGRATION_ROLE.sql` no SQL Editor, na mesma
   sessão de um `SET app.migration_password = '<senha>'`, para criar
   `investfacil_migrate` (LOGIN INHERIT, owner do schema) e as roles de grupo.
   Depois execute `docs/supabase/PROVISION_RUNTIME_ROLE.sql` com
   `SET app.runtime_password = '<senha>'` para criar `investfacil_runtime`
   (LOGIN INHERIT, membro de `investfacil_app`). Nenhuma senha fica no arquivo.
4. Execute `docs/supabase/STORAGE_SETUP.sql` para criar o bucket privado
   `videos`.
5. Configure no serviço WEB no Render (somente runtime, DML):
   - `SPRING_DATASOURCE_URL` / `USERNAME` / `PASSWORD` da identidade de
     runtime (ex.: `investfacil_runtime`, membro de `investfacil_app`, sem DDL).
   - **Nenhum `SPRING_FLYWAY_*` no web service.** O perfil `prod` sobe com
     `spring.flyway.enabled=false`. O `FlywaySeparationGuard` **falha o
     startup em `prod`** se o web tiver Flyway habilitado ou qualquer
     credencial de migration (`SPRING_FLYWAY_URL/USER/PASSWORD`).
6. Aplique o schema ANTES do web, com um **job separado** (ver seção 3), que é
   o único a receber `SPRING_FLYWAY_URL` / `SPRING_FLYWAY_USER` /
   `SPRING_FLYWAY_PASSWORD` da identidade de migration (`investfacil_migrate`
   ou owner). O job aplica V1–V20 e encerra; o seed de conteúdo roda no web
   (`app.seed.content=true`). **Nunca** passe `SPRING_FLYWAY_*` ao web service.

> **Nunca** use `ddl-auto=update`. O schema é exclusivamente Flyway
> (`ddl-auto=validate` no web; `none` no job `migrate`).

## 3. Render (backend)

### 3.0 Job de migration separado (SEC-001-11)

O Flyway **não** roda no startup do web. Antes de subir/promover o web service,
execute um **Job separado** com a **mesma imagem**, em um ambiente que só
recebe a credencial de migration:

- perfil: `migrate` (`--spring.profiles.active=migrate`);
- comando (Docker, mesma imagem do web):
  `java -jar /app/app.jar --spring.profiles.active=migrate`
  (a mesma entrada `java -jar app.jar` roteia para
  `com.investfacil.api.migration.MigrationApplication`);
- env SOMENTE no job: `SPRING_FLYWAY_URL`, `SPRING_FLYWAY_USER`
  (`investfacil_migrate` ou owner), `SPRING_FLYWAY_PASSWORD`, além da conexão
  do datasource que o job precisar — **nunca** `SPRING_FLYWAY_*` no web;
- o job é **não-web** (`spring.main.web-application-type=none`), aplica
  V1–V20, valida o histórico e **encerra com código 0** (falha = código 1).
  O deploy do web deve depender do sucesso do job (job → web).

O Render **não** declara one-off jobs no Blueprint (não existe `type: job`). Crie o job pelo painel/API do Render a partir de um serviço dedicado de migration (não do web), ou execute a migration em CI antes do deploy. Um one-off job herda as variáveis do serviço-base e a API não permite override de env; por isso o serviço-base do job precisa ter `SPRING_FLYWAY_*`. O web continua sem essas variáveis.
Este documento **não** altera nem lê credenciais; nenhum segredo vai no
`render.yaml` nem no repositório. **Não** executar contra produção sem
autorização explícita e backup (ver seção 6).

### 3.1 Web service

1. Crie um Web Service a partir do repositório, runtime Docker,
   `backend/Dockerfile`, health check `/actuator/health`.
   `SPRING_PROFILES_ACTIVE=prod`.
2. Preencha as variáveis do `render.yaml` (as marcadas `sync: false`).
3. Gere `JWT_SECRET` (48 bytes Base64) e `APP_MFA_KEY` (32 bytes Base64) no
   painel. Não reutilize valores locais.
4. `EXPOSE_DEV_TOKENS=false`, `MAIL_ENABLED=true`, `RESEND_API_KEY`,
   `MAIL_FROM` e `FRONTEND_BASE_URL` (URL pública do Vercel) em produção. Sem
   o provedor, a conta é criada como não verificada e o login continua liberado
   (decisão da V9); o link oficial só chega quando o Resend está configurado.
5. `CORS_ALLOWED_ORIGINS` pode ficar com o domínio do Vercel; o proxy torna o
   tráfego same-origin, mas a configuração explícita evita liberar `*`.
   No Google Cloud Console, adicione `https://invest-facil-beige.vercel.app`
   (e as origens locais de desenvolvimento) em **Authorized JavaScript
   origins** do OAuth Client. Sem isso o GSI responde
   `The given origin is not allowed for the given client ID`; se o app estiver
   em Testing, cadastre test users ou publique o consent screen.
6. Valide:
   - `GET /actuator/health` → `UP`.
   - `GET /v3/api-docs` → 200.
   - `GET /api/v1/progress/summary` sem token → 401 (fail-closed).
   - `GET /api/v1/content/categories` → 200 com 8 trilhas.
   - Swagger UI abre sem erros de CSP.
7. **Proxy e rate limit:** `TRUST_PROXY=false` é o padrão seguro. Se o Render
   encaminhar `X-Forwarded-For`, configure `TRUST_PROXY=true` e
   `TRUSTED_PROXIES` apenas com os IPs do proxy (não use `*`). Sem isso, o bucket
   de rate limit é compartilhado pelo IP do proxy; o throttle de login por par
   (conta+IP) continua ativo, mas monitore 429 e ajuste. Não confie em header enviado
   diretamente pelo cliente.

## 4. Vercel (frontend)

1. Importe o repositório, root `frontend/`.
2. Configure `API_PROXY_TARGET=https://<seu-servico>.onrender.com`.
3. Build `npm run build`; output Next.js padrão.
4. O rewrite `/api/:path*` mantém cookies e evita CORS no navegador.
5. Teste o fluxo completo: onboarding → cálculo do índice → autenticação →
   dashboard → aula → quiz → simulador → logout. Confirme também
   `/api/v1/onboarding/estimate` (público) e `/api/v1/onboarding/me` (JWT).

## 5. Vídeos

1. Crie o bucket privado `videos` (script acima).
2. Faça login como ADMIN. Crie/verifique o usuário pelo fluxo normal e promova-o
   no banco como owner (a promoção não é exposta pela API):

```sql
UPDATE investfacil.users
SET role = 'ADMIN'
WHERE lower(email) = lower('admin@seudominio.com');
```

   Depois use:

```http
POST /api/v1/admin/videos/{lessonId}
Content-Type: multipart/form-data
Authorization: Bearer <access token>

file=<mp4/webm/mov até 50 MB>
```

3. O backend valida MIME, assinatura do container, tamanho e envia ao Storage
   usando a service role key (somente no servidor). O objeto nunca passa pelo
   filesystem efêmero do Render.
4. A reprodução usa `GET /api/v1/content/lessons/{slug}/video`, que devolve uma
   URL assinada de curta duração.

Sem credenciais do Supabase, o player exibe “vídeo em preparação”. Isso é
intencional: nenhum vídeo fictício é apresentado como publicado.

## 6. Rollback

- O deploy do Render mantém o build anterior; use “Rollback” no painel.
- Migrations são forward-only. Antes de uma migration destrutiva, faça backup
  no Supabase (Point-in-Time Recovery ou dump).
- Nunca execute `DROP`/`TRUNCATE` em produção sem backup e janela combinada.
- **Ordem de deploy = job `migrate` → web.** Em rollback, reverta o web
  primeiro e só então considere o estado do schema; **não** faça downgrade de
  schema e **não** re-habilite Flyway no web service. Em emergência extrema,
  rodar Flyway no web exige aprovação explícita e tempo limitado, registrando
  incidente (a separação SEC-001-11 é o padrão). Manter a credencial de
  migration em secret do job/job anterior; rotacionar após implantação.

## 7. Checklist de release

- [ ] `mvn -B clean verify` verde (63 testes, incluindo Testcontainers).
- [ ] `npm test` verde (6 testes) e `npm run build` verde.
- [ ] Health check `UP` no ambiente publicado.
- [ ] Swagger e `/v3/api-docs` públicos.
- [ ] Rota protegida sem token → 401.
- [ ] Cadastro/login/refresh/logout testados no domínio publicado.
- [ ] Cookie `HttpOnly`, `Secure`, `SameSite=Strict` conferido no DevTools.
- [ ] Nenhum segredo em `git grep`/histórico.
- [ ] Conta demo desabilitada ou com senha rotacionada após a apresentação.
