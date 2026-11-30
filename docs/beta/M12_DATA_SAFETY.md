# M12 — Data Safety (matriz baseada no código)

**Data:** 29/11/2026
**Versão analisada:** Android 1.0.0 (versionCode 10), AAB RC
**Status:** matriz pronta; formulário **não submetido** (sem sessão Play Console).

## Método

Verificação de `mobile/`, `backend/`, `frontend/`, manifesto do AAB,
`package.json`, `app.json`, permissões e dependências. Não foi usada apenas a
página de privacidade.

## Dados coletados

| Categoria Play | Dado concreto | Coletado | Obrigatório | Finalidade | Compartilhado | Exclusão |
|---|---|---|---|---|---|---|
| Informações pessoais | nome, e-mail | Sim | Sim (conta) | conta, autenticação, segurança | Não | anonimizado |
| Informações pessoais | senha | Sim (hash) | Sim | autenticação | Não | removida |
| Fotos | avatar opcional | Sim, se enviado | Não | personalização do perfil | Não | removido |
| Informações financeiras | metas, faixa de renda, poupança, despesas, dívidas, reserva | Sim, informado pelo usuário | Não | funcionalidade educativa e projeções | Não | anonimizado |
| Informações financeiras | carteira fictícia, ordens simuladas | Sim | Não | Paper Trading educativo | Não | removido/anonimizado |
| Atividade no app | aulas, vídeos, quiz, XP, conquistas, sequência | Sim | Sim | progresso educacional | Não | pseudonimizado |
| Atividade no app | eventos de aprendizagem e funil (aula iniciada/concluída, quiz, prática) | Sim | Sim | melhoria do produto e histórico | Não | pseudonimizado |
| Atividade no app | domínio por conceito e revisões recomendadas | Sim | Não | personalização educacional | Não | pseudonimizado |
| Atividade no app | atividades práticas concluídas | Sim | Não | histórico e XP | Não | anonimizado/removido |
| Atividade no app | preferências de notificação | Sim | Não | entrega de notificações | Não | removido |
| Informações e desempenho do app | logs de erro, traceId, status HTTP | Sim (servidor) | Sim | segurança e operação | Não | retenção de segurança |
| IDs de dispositivo | token push / device ID | **Não no beta** | Não | push, quando habilitado | Não | removido |
| Localização | — | Não | — | — | — | — |
| Contatos | — | Não | — | — | — | — |
| Saúde | — | Não | — | — | — | — |
| Mensagens | — | Não | — | — | — | — |
| Áudio/voz | — | Não (permissão removida em 1.0.0) | — | — | — | — |
| ID de publicidade | — | Não | — | — | — | — |

## Práticas

- **Venda de dados:** não.
- **Publicidade:** não há SDK de anúncios; não há Advertising ID.
- **Analytics de terceiros:** não há Sentry/Firebase Analytics/Amplitude/
  Mixpanel/Segment. A M13 adiciona um analytics próprio, pseudônimo e agregado,
  sem respostas financeiras detalhadas, senhas ou conteúdo de reflexões.
- **Painel interno:** métricas agregadas acessíveis apenas por ADMIN.
- **Rastreamento entre apps/sites:** não.
- **Criptografia em trânsito:** HTTPS/TLS em website, API e Storage.
- **Criptografia em repouso:** depende do provedor (PostgreSQL/Render,
  Supabase Storage); não declarar criptografia própria do app.
- **Exclusão de conta:** no app (Perfil → Excluir) e no website
  `https://invest-facil-beige.vercel.app/excluir-conta`.
- **Exclusão de dados:** anonimização/remoção; sessões, refresh tokens e
  dispositivos revogados; logs de segurança podem ser retidos pelo prazo legal.
- **Crianças:** produto destinado a maiores de 18 anos; não é designed for
  children.
- **Conta opcional?** Não; o app exige conta para progresso e dados pessoais.

## Processadores e terceiros

| Serviço | Dados | Observação |
|---|---|---|
| Render | tráfego HTTPS, IP, logs de aplicação | hospedagem do backend |
| Vercel | tráfego HTTPS, logs de acesso | website e assets |
| Supabase Storage | nenhum dado pessoal do aluno | vídeos públicos do Módulo 01 |
| Google OAuth | e-mail e nome | Sim, quando usado | Não | autenticação Google no website | Não | conta anonimizada |
| Expo/FCM | token push, se habilitado | atualmente **não configurado** |
| Resend | e-mail, se habilitado | atualmente **não configurado** |

Processadores de hospedagem não são “compartilhamento” para venda; revisar
contratos/DPA antes de declarar.

## Permissões Android no RC 1.0.0

Verificado com `aapt dump permissions` no APK universal e `bundletool` no AAB:

- `INTERNET`, `ACCESS_NETWORK_STATE`: rede.
- `POST_NOTIFICATIONS`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`,
  `com.google.android.c2dm.permission.RECEIVE`: notificações (push remoto ainda
  não configurado).
- `USE_BIOMETRIC`/`USE_FINGERPRINT`: suporte do armazenamento seguro.
- `com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE`:
  biblioteca do Play Install Referrer; não envia dados ao backend.
- `CAMERA` e `RECORD_AUDIO`: **ausentes** no AAB/APK 1.0.0 final; o avatar usa
  o seletor de fotos do sistema.
- `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE` e `WRITE_EXTERNAL_STORAGE` não
  são solicitadas; o Photo Picker entrega apenas a foto escolhida.

## Divergências a revisar antes de submeter

- [ ] Confirmar se IP/user-agent de sessão serão declarados como “App info and
  performance” ou “Device or other IDs”.
- [ ] Confirmar retenção jurídica de logs de segurança.
- [ ] Confirmar DPA/transferência internacional de Render/Vercel/Supabase.
- [ ] Revisar a política de privacidade publicada contra esta matriz.
- [ ] Só declarar push/device IDs se Firebase/EAS forem ativados antes do beta.

## URL de exclusão

`https://invest-facil-beige.vercel.app/excluir-conta`

A rota reutiliza `DELETE /api/v1/users/me` com senha + confirmação `EXCLUIR`,
exige sessão autenticada e oferece canal por e-mail para quem perdeu acesso.
