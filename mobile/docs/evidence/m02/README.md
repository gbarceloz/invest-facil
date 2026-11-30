# Evidências M02 — paridade e sincronização

**Data:** 25/11/2026
**Ambiente:** Windows 11, Node 26.13, Docker Desktop 29.8.2, backend local em
`localhost:8081`, site Next.js em `localhost:3000`, app web em viewport 390×844.
**Backend:** PostgreSQL 17 via Docker Compose, profile `dev`.
**Dados:** usuários descartáveis de teste (`sync-*@example.com`,
`account-*@example.com`); nenhuma credencial real.

## Screenshots

| Arquivo | Tela |
|---|---|
| `dashboard-mobile.jpg` | dashboard do app com 310 XP, 2 aulas, nível 2, 4/7 conquistas |
| `dashboard-site.jpg` | mesmo usuário no site Next.js, mesmos XP/nível/conquistas |
| `seguranca-mobile.jpg` | tela de segurança após desativar MFA |

## Comandos executados

```powershell
cd mobile
npm run typecheck
npm test
npx expo-doctor
npx expo install --check
npx expo export --platform android
npx expo export --platform web
npm run sync:test
npm run account:test
```

```powershell
cd frontend
npm test
```

```powershell
cd backend
$env:JAVA_HOME='<caminho-do-jdk-21>'
$env:DOCKER_HOST='tcp://127.0.0.1:2375'
mvn -B -Pdocker-desktop-newapi test
```

## Resultados

- Mobile: **24 testes**, 0 falhas; `expo-doctor` **20/20**; bundle Android
  Hermes de 5,6 MB; export web concluído.
- Backend: **64 testes**, 0 falhas; inclui `MvpFlowIntegrationTest` com os dois
  novos testes de endpoints mobile.
- Frontend web: **12 testes**, 0 falhas.
- `sync:test` (backend real, duas sessões independentes):
  - aula concluída no site → app vê `completedLessons=1`;
  - quiz no app → site vê 100%, mesmo XP/nível/conquistas;
  - conclusão repetida `alreadyCompleted=true`, `xpAwarded=0`;
  - duas submissões concorrentes de quiz mantêm XP estável;
  - refresh mobile rotacionado; reuso do token antigo retorna 401.
  - resultado: `PASS` (`xpAfterLesson=70`, `xpAfterQuiz=120`).
- `account:test` (backend real):
  - MFA setup/enable, login exige challenge, verify TOTP, disable;
  - troca de senha, senha antiga rejeitada, refresh antigo revogado.
  - resultado: `PASS`.
- Site Next.js e app web contra o mesmo backend: **310 XP**, nível
  **Explorador**, **2 aulas**, **4/7 conquistas**, mesma próxima aula
  (`reserva-de-emergencia`), MFA inativo após desativação.
- Busca no app contra o backend real: termo `bitcoin` retornou 7 aulas.
- Banco: `xp_ledger` do usuário de teste contém 2 linhas
  `LESSON_COMPLETED`, 2 `QUIZ_PASSED` e 3 `ACHIEVEMENT`; nenhuma duplicação de
  XP apesar de 4 tentativas de quiz e submissões concorrentes.

## O que não foi validado

- APK/AAB e execução em emulador/dispositivo Android: SDK Android/`adb`
  ausentes neste host.
- SecureStore, player `expo-video`, câmera, push e deep links em dispositivo.
- Execução do app nativo em aparelho intermediário; performance de startup/FPS
  ainda não medida em hardware real.

## Como repetir

```powershell
# backend real
docker compose up -d --build

cd mobile
npm run sync:test
npm run account:test

# preview web na origem permitida pelo CORS local
npx expo export --platform web --output-dir dist/web
Copy-Item tools/mobile-preview.html dist/web/
node tools/static-server.mjs dist/web 3000
```

Os testes de sincronização exigem o backend real; o mock em `tools/mock-api.mjs`
não é evidência de integração.
