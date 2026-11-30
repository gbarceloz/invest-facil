# M13 — Release notes (1.1.0)

**Data:** 30/11/2026
**Versão mobile:** 1.1.0 (versionCode 11)
**AAB:** `mobile/artifacts/investfacil-m13-release.aab`
**AAB SHA-256:** `C30755548B9830673233201AE725338DB779F61E13136022707D4B5BC113068E`

## Entregue

- Plataforma de conteúdo com unidades, metadados, fontes, exercícios,
  versionamento e fluxo editorial (DRAFT→IN_REVIEW→APPROVED→PUBLISHED).
- Catálogo compartilhado entre website e Android; cache invalidado no seed e
  em alterações editoriais.
- Módulo 02 “Orçamento e organização financeira” com 9 aulas textuais, 27
  questões explicadas, 9 exercícios e fontes institucionais.
- Aulas textuais concluem pelo quiz, sem exigir vídeo.
- Histórico de aprendizagem, domínio por conceito, revisões e recomendação da
  próxima atividade, com motivo e opção de adiar no website.
- Laboratórios de orçamento e reserva integrados às aulas e às metas.
- Analytics próprio pseudônimo e painel administrativo agregado.
- Painel editorial web e documentação de produção audiovisual do Módulo 02.

## Validado

- Backend 116/116; frontend 48/48 + build; mobile 38/38 + typecheck; E2E 12/12.
- Jornada real em produção: aula textual → quiz 100% → conclusão → dashboard →
  prática → laboratórios → exclusão de conta.
- AVD Android 17: aula textual, dashboard e laboratório de orçamento com
  conclusão registrada.
- CI `main` verde; deploy Render/Vercel com migração V19 aplicada.

## Não incluído / bloqueado

- Vídeos do Módulo 02: apenas roteiros; nenhum MP4 declarado publicado.
- Publicação na Play Store: não autorizada; AAB não enviado.
- Teste em hardware físico: ADB sem dispositivo.
- Login Google nativo e push remoto: pendências externas já documentadas.

## Riscos e limites

- Domínio de conceito é indicativo educacional, não certificação.
- Tempo de vídeo é posição do player, não atenção comprovada.
- Analytics não cobre usuários anteriores à M13 no início do funil.
- Metas e simulações continuam educativas, sem dinheiro real.
