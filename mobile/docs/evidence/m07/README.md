# Evidências M07 — operação, conta e evolução

**Data:** 28/11/2026
**Worktree mobile:** `C:\Users\gabri\.local\share\opencode\worktree\8c6beb\lucky-otter`
**Backend de produção:** `https://invest-facil.onrender.com`
**Frontend oficial:** `https://invest-facil-beige.vercel.app`

## 1. Entregas concluídas

| Entrega | Resultado | Evidência |
|---|---|---|
| Exclusão de conta LGPD | **PASS** | backend + tela mobile; produção `DELETE /users/me` → 204, relogin 401, token antigo 401 |
| Migration V15 | **PASS** | colunas `deletion_requested_at`/`deleted_at`, guarda de e-mail com exceção de anonimização |
| Privacidade no website | **PASS** | `https://invest-facil-beige.vercel.app/privacidade` → 200 |
| Dashboard — metas do perfil | **PASS** | card mostra meta de reserva e poupança mensal reais do onboarding |
| Contraste de botão desabilitado | **PASS** | opacidade 0.45 → 0.62, validado visualmente |
| App Links no APK M07 | **PASS** | `verified`; manifest com host e `autoVerify` |
| APK/AAB 0.5.0 | **PASS** | universal, ARM64 e AAB assinados; versionCode 5 |

## 2. Exclusão de conta

Fluxo implementado:

- `DELETE /api/v1/users/me` com senha (quando aplicável) e confirmação `EXCLUIR`.
- Sessões, refresh tokens, tokens de e-mail, avatar e dispositivos de push revogados.
- Onboarding e simulações financeiras zerados/anonimizados.
- Usuário mantém histórico de aprendizagem pseudonimizado (XP, aulas, quizzes).
- E-mail substituído por `deleted+<uuid>@anon.invalid`; nome “Conta removida”;
  senha trocada por hash aleatório; Google/MFA/avatar removidos.
- JWT antigo deixa de autenticar (`JwtAuthenticationFilter` rejeita `deleted_at`).
- Login com o e-mail original retorna 401.

Testes:

- `AccountDeletionIntegrationTest`: confirmação errada 400, senha errada 401,
  exclusão 204, token antigo 401, relogin 401, banco anonimizado.
- Maven: **86/86**.
- Mobile: **36/36** (Jest) e TypeScript sem erros.

Validação real em produção:

- conta demo M06 usada para o teste;
- `DELETE /api/v1/users/me` → **204**;
- login novamente → **401**;
- access token antigo → **401**;
- conta demo removida (anonimizada).

Tela mobile validada no AVD:
`delete-account.png` (antes) e `delete-filled2.png` (formulário).
Após confirmar, o app voltou para o login.

## 3. Privacidade e LGPD

- Página `/privacidade` publicada na Vercel (**200**), com dados coletados,
  finalidades, bases legais, compartilhamento, retenção, exclusão, direitos,
  segurança, cookies e menores.
- Link no rodapé do website e no aceite do onboarding.
- A tela mobile de exclusão explica o que é removido e o que permanece
  pseudonimizado.

## 4. Dashboard e UX

- Card de saúde financeira agora mostra:
  - meta de reserva de emergência;
  - poupança mensal informada.
- Dados vêm de `OnboardingProfile.health`, sem estimativas inventadas.
- Botões desabilitados ficaram legíveis (opacidade maior).
- Tela de exclusão usa confirmação literal e estados de erro/loading.

## 5. Artefatos M07

| Artefato | Tamanho | SHA-256 |
|---|---:|---|
| `mobile/artifacts/investfacil-m07-arm64-release.apk` | 34.456.957 B | `063A777284AF640E716E6A86D0725A92A10BE6C74D1E72D4B72483B0F18E56D3` |
| `mobile/artifacts/investfacil-m07-universal-release.apk` | 58.988.598 B | `53B9651D9827889FBC87F68C1025B9B4A61C7D778083ABFF346C6D197709D0E6` |
| `mobile/artifacts/investfacil-m07-release.aab` | 41.594.387 B | `F29298CDA971268EF3B6CC053150B1AEA9FF52CE132746A92B15A26B93F9416F` |

- `versionName=0.5.0`, `versionCode=5`, `targetSdk=36`, `minSdk=24`.
- `zipalign -P 16`: verification successful.
- Assinatura de upload mantida.

## 6. Ainda bloqueado / próximo

- **Celular físico:** ainda não aparece no ADB; AVD usado.
- **Firebase/EAS:** sem autenticação/projeto; push real não entregue.
- **Supabase Storage:** sem login/service role; vídeo privado real e aula com
  vídeo continuam pendentes.
- **Play Store:** AAB 0.5.0 pronto, mas listing, Data Safety, classificação,
  capturas e política de conta ainda precisam de revisão antes de publicação.
  Checklist: [`docs/release/PLAY_STORE_CHECKLIST.md`](../../release/PLAY_STORE_CHECKLIST.md).
- **Dashboard/Ferramentas:** metas financeiras persistidas, simuladores
  adicionais e paper trading não foram implementados nesta entrega.

## 7. Arquivos

- Backend: `AccountDeletionService`, `V15__account_deletion.sql`,
  `UserController`, `UserDtos`, `User`, `JwtAuthenticationFilter`.
- Mobile: `src/app/excluir-conta.tsx`, `src/app/(tabs)/perfil.tsx`,
  `src/services/api/client.ts`, `src/app/(tabs)/index.tsx`.
- Website: `frontend/app/privacidade/page.tsx`, link no onboarding e rodapé.
- Evidências: `delete-account.png`, `delete-filled2.png`.
