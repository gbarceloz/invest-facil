# Mobile — Invest Fácil

Leia antes de alterar `mobile/`:

1. `mobile/README.md` — stack, comandos, riscos e status.
2. `mobile/docs/MOBILE_MEMORY.md` — decisões, erros e padrões.
3. `docs/architecture/mobile-app.md` — auditoria e mapa de migração.
4. `.claude/skills/invest-facil-mobile/SKILL.md` — procedimento operacional.

Regras rápidas:

- O site (`frontend/`), o backend (`backend/`), migrations, deploy e o registry
  de agentes não pertencem a esta frente sem aprovação explícita.
- Não use WebView como substituto de React Native.
- Não coloque segredos em `EXPO_PUBLIC_*`.
- Access token só em memória; refresh token no SecureStore.
- Toda mudança deve passar `npm run typecheck` e `npm test`.
- Se o backend real não estiver disponível, deixe claro que o mock não é
  evidência de integração.
