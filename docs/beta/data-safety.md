# Data Safety — rascunho para revisão (0.8.0)

Preencher no Play Console somente após revisão jurídica. Este documento é um
rascunho técnico, não a declaração final.

## Dados coletados

| Categoria | Exemplo | Finalidade | Obrigatório | Compartilhado |
|---|---|---|---|---|
| Informações pessoais | nome, e-mail | conta e autenticação | sim | não |
| Informações financeiras | metas, aportes, carteira fictícia | funcionalidade educativa | não | não |
| Atividade no app | aulas, quiz, XP, progresso | progresso educacional | sim | não |
| Identificadores | ID de usuário, token de dispositivo | sessão e push | sim | não |
| Diagnóstico | erros e métricas agregadas | operação e segurança | sim | não |

## Práticas

- Dados são transmitidos em HTTPS.
- Senhas são armazenadas com hash; nunca em texto puro.
- Tokens de sessão e service role não são registrados em logs.
- O usuário pode excluir a conta em `/app/perfil` ou `DELETE /api/v1/users/me`;
  a exclusão anonimiza dados e revoga sessões/dispositivos.
- Não há venda de dados.
- Não há execução de ordens reais; o paper trading é fictício.
- Push é opcional e pode ser revogado nas preferências.
- Retenção: enquanto a conta existir; após exclusão, dados pessoais são
  anonimizados e registros de auditoria ficam sem vínculo direto.

## Pendências

- [ ] confirmar quais campos de diagnóstico são enviados a terceiros (Render,
  Vercel, provedor de push);
- [ ] revisar transferência internacional (Render/Vercel/Supabase);
- [ ] definir contato de suporte e encarregado de dados;
- [ ] validar com a política de privacidade publicada.
