# M12 — Plano de testes e critérios de aceite

**Versão:** 1.0.0 RC (versionCode 10)
**Ambientes:** produção Render/Vercel, AVD Android 17, website.

## Gates técnicos

| Gate | Critério | Evidência |
|---|---|---|
| Backend | 111/111 testes | `mvn test` |
| Frontend | 48/48 + build | `npm test`, `npm run build` |
| Mobile | 37/37 + tsc | `npm test`, `npm run typecheck` |
| AAB | targetSdk 36, minSdk 24, assinado | bundletool/jarsigner |
| Permissões | sem CAMERA/RECORD_AUDIO | manifesto do AAB |
| Vídeos | 8 endpoints 200 EXTERNAL, player real | AVD + API |
| Paper Trading | compra/venda/reset | produção/AVD |
| Metas | CRUD/aporte/retirada | produção |
| Exclusão web | `/excluir-conta` 200 + exclusão real | navegador + API |
| App Links | assetlinks 200 e aula abre | Android |
| AVD | instalação, cold start, smoke | capturas |

## Matriz funcional (executar no RC)

| # | Cenário | Resultado esperado |
|---|---|---|
| 1 | Cadastro + onboarding | conta criada, 5 etapas concluídas |
| 2 | Login e logout | sessão persistida, logout limpa tokens |
| 3 | Recuperação de senha | e-mail ou fallback documentado |
| 4 | Dashboard | missão, XP, saúde e atalhos |
| 5 | Metas | criar, aportar, retirar, pausar, excluir |
| 6 | Aula 1 | vídeo real, play/pause/seek, retomada |
| 7 | Quiz | 3 fichas, aprovação, XP/conquistas |
| 8 | Renda fixa | CDI 100%/12m/12% → R$ 1.120 |
| 9 | Paper Trading | carteira, compra, venda, histórico, reset |
| 10 | Perfil | nome, avatar, sessões, MFA |
| 11 | Exclusão app | confirmação, login antigo falha |
| 12 | Exclusão web | `/excluir-conta`, confirmação, login falha |
| 13 | App Links HTTPS | aula, metas, paper, renda-fixa e mercado abrem a tela correta |
| 14 | Offline/erro | mensagens claras, sem crash |
| 15 | Custom scheme | `investfacil://metas`, `/paper` e `/renda-fixa` abrem a tela correta |

## Evidências exigidas

- print ou vídeo de cada cenário;
- resposta HTTP/JSON quando aplicável;
- versão do app e modelo do aparelho;
- logs de crash/console, se houver;
- hash do APK/AAB usado.

## P0/P1/P2

- **P0:** segurança, perda de dados, cálculo financeiro errado, crash no fluxo
  principal, exclusão que não exclui.
- **P1:** login intermitente, vídeo que não reproduz, paper trading que aceita
  estado inválido, App Link quebrado, erro de acessibilidade grave.
- **P2:** texto, espaçamento, ícone, ordenação, performance não bloqueante.

P0/P1 impedem o beta. P2 pode ir para a próxima iteração com registro.

## Fora do escopo desta rodada

- Google OAuth nativo (sem credenciais);
- push remoto (sem Firebase/EAS);
- vídeo privado (sem Supabase service role);
- teste em hardware físico (ADB sem dispositivo);
- publicação na Play Store (sem autorização/conta).
