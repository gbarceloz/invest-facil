# Matriz de paridade website ↔ Android — M13

**Data:** 30/11/2026
**Website:** `frontend/` (`https://invest-facil-beige.vercel.app`)
**Android:** `mobile/` (`br.com.investfacil.app`, 1.0.0 RC)
**Backend:** API única no Render; Android e website usam os mesmos endpoints.

Estados: **NATIVO E COMPLETO**, **EXISTE MAS PRECISA DE ADAPTAÇÃO**,
**AUSENTE NO MOBILE**, **PARCIAL**, **NÃO APLICÁVEL AO ANDROID**,
**BLOQUEADO POR DEPENDÊNCIA EXTERNA**.

## Repositório e build

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Código-fonte versionado | `frontend/` | `mobile/` | Integrar ao repositório principal | **NATIVO E COMPLETO** — `mobile/` versionado, `node_modules`, `android/`, `dist/`, `artifacts/` ignorados |
| Build reproduzível | `npm ci && npm run build` | `npm ci && npx expo prebuild && gradle` | Documentar e validar | **NATIVO E COMPLETO** — `mobile/README.md` |
| Assinatura/release | Vercel | keystore local | Preservar procedimento | **NATIVO E COMPLETO** — variáveis `ANDROID_UPLOAD_*`, fora do Git |

## Entrada e autenticação

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Login e-mail/senha | Sim | Sim | — | **NATIVO E COMPLETO** |
| Cadastro | Sim | Sim | — | **NATIVO E COMPLETO** |
| Recuperar/redefinir senha | Sim | Sim | — | **NATIVO E COMPLETO** |
| Verificação de e-mail | Sim | Sim | — | **NATIVO E COMPLETO** |
| Login Google | Sim (GSI web) | Não | dependência nativa | **WEB CHEGA AO GOOGLE; ANDROID NÃO IMPLEMENTADO** — login completo sem credencial de teste; não anunciar no app. Ver `docs/beta/M12_OAUTH_PUSH.md` |
| MFA TOTP | Sim | Sim (`/seguranca`) | — | **NATIVO E COMPLETO** |
| Sessões e revogação | Sim | Sim | — | **NATIVO E COMPLETO** |
| Logout | Sim | Sim | — | **NATIVO E COMPLETO** |
| Exclusão de conta | Sim | Sim (`/excluir-conta`) | — | **NATIVO E COMPLETO** |
| Onboarding | Sim | Sim (`/comecar`) | — | **NATIVO E COMPLETO** |
| Termos/privacidade | Sim | Links externos | Página legal pode ser web | **NÃO APLICÁVEL AO ANDROID** — botões abrem o website |
| App Links | HTTPS | Sim | — | **NATIVO E COMPLETO** — aula, metas, paper, renda fixa e mercado; custom scheme corrigido no M12 |

## Dashboard

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Próxima aula/missão | Sim | Sim | — | **NATIVO E COMPLETO** |
| XP, nível e progresso | Sim | Sim | — | **NATIVO E COMPLETO** |
| Conquistas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Saúde financeira | Sim | Sim | — | **NATIVO E COMPLETO** |
| Resumo de metas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Dashboard educacional (próxima atividade, revisões, domínio) | Sim | Sim | — | **NATIVO E COMPLETO** |
| Cotação/mercado | Sim | Sim | — | **NATIVO E COMPLETO** |
| Atalhos educacionais | Sim | Sim | — | **NATIVO E COMPLETO** |

## Metas financeiras

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Criar/editar/excluir | Sim | Sim | — | **NATIVO E COMPLETO** |
| Categoria e prioridade | Sim | Sim | — | **NATIVO E COMPLETO** |
| Aportes/retiradas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Pausar/retomar/concluir | Sim | Sim | — | **NATIVO E COMPLETO** |
| Histórico | Sim | Sim | — | **NATIVO E COMPLETO** |
| Projeção e resumo | Sim | Sim | — | **NATIVO E COMPLETO** |

## Educação

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Categorias/trilhas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Módulos e aulas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Markdown/fichas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Vídeo real | Sim (Storage público) | Sim | Registrar catálogo na API | **NATIVO E COMPLETO** — 8 MP4s reais, `video_assets.external_url` |
| Player: play/pause/seek/fullscreen | Sim | Sim (`expo-video`) | — | **NATIVO E COMPLETO** |
| Retomada de posição | Parcial (elemento HTML) | Sim | Persistir posição no backend | **NATIVO E COMPLETO** — `LessonStatus.videoPositionSeconds` + save no background |
| Progresso de vídeo | Sim | Sim | — | **NATIVO E COMPLETO** |
| Quiz e aprovação | Sim | Sim | — | **NATIVO E COMPLETO** |
| XP/conquistas/conclusão | Sim | Sim | — | **NATIVO E COMPLETO** |
| Biblioteca e artigos | Sim | Sim | — | **NATIVO E COMPLETO** |
| Busca | Sim | Sim | — | **NATIVO E COMPLETO** |
| Unidades e metadados de aula (objetivos, nível, fontes, versão) | Sim | Sim | — | **NATIVO E COMPLETO** — website e app consomem o mesmo catálogo |
| Aulas textuais com quiz e prática | Sim | Sim | — | **NATIVO E COMPLETO** — Módulo 02 |
| Atividades práticas (reflexão, orçamento, reserva) | Sim | Sim | — | **NATIVO E COMPLETO** — conclusão idempotente e XP |
| Histórico e domínio de conceitos | Sim | Sim | — | **NATIVO E COMPLETO** — dashboard educacional |
| Recomendação de revisão e adiamento | Sim | Parcial | — | **PARCIAL** — app exibe recomendação; adiar é feito no website |
| Laboratório de orçamento | Sim (`/app/labs/orcamento`) | Sim (`/labs/orcamento`) | — | **NATIVO E COMPLETO** |
| Laboratório de reserva | Sim (`/app/labs/reserva`) | Sim (`/labs/reserva`) | — | **NATIVO E COMPLETO** — cria meta via API existente |

## Simuladores

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Juros compostos | Sim | Sim | — | **NATIVO E COMPLETO** |
| Inflação | Sim | Sim | — | **NATIVO E COMPLETO** |
| Comparação de cenários | Sim | Sim | — | **NATIVO E COMPLETO** |
| Simulações salvas | Sim | Sim | — | **NATIVO E COMPLETO** |
| Renda fixa/CDI/Selic/CDB/Tesouro/poupança | Sim | Sim | — | **NATIVO E COMPLETO** |
| Premissas, IR, IOF e dias corridos | Sim | Sim | — | **NATIVO E COMPLETO** |

## Paper trading

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Carteira e saldo fictício | Sim | Sim | — | **NATIVO E COMPLETO** |
| Compra/venda | Sim | Sim | — | **NATIVO E COMPLETO** |
| Preço/fonte/timestamp | Sim | Sim | — | **NATIVO E COMPLETO** |
| Preço médio e posições | Sim | Sim | — | **NATIVO E COMPLETO** |
| Realizado/não realizado | Sim | Sim | — | **NATIVO E COMPLETO** |
| Histórico e evolução | Sim | Sim | — | **NATIVO E COMPLETO** |
| Reset e idempotência | Sim | Sim | — | **NATIVO E COMPLETO** |

## Perfil e segurança

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Editar nome | Sim | Sim | — | **NATIVO E COMPLETO** |
| Avatar (enviar/remover) | Sim | Sim | Implementar | **NATIVO E COMPLETO** — `expo-image-picker` + `POST/DELETE /users/me/avatar` |
| MFA | Sim | Sim | — | **NATIVO E COMPLETO** |
| Sessões/dispositivos | Sim | Sim | — | **NATIVO E COMPLETO** |
| Preferências de notificação | Website não expõe push | Sim | Exclusivo mobile | **NATIVO E COMPLETO** |
| Excluir conta | Sim | Sim | — | **NATIVO E COMPLETO** |

## Mercado e páginas institucionais

| Funcionalidade | Website | Mobile | Necessidade | Resultado |
|---|---|---|---|---|
| Mercado financeiro (trilha) | `/app/mercado-financeiro` | Mapa em `/aprender` | Equivalente nativo | **NATIVO E COMPLETO** |
| Cripto/Bitcoin | Sim | Sim | — | **NATIVO E COMPLETO** |
| Landing page | Sim | — | Aquisição web | **NÃO APLICÁVEL AO ANDROID** |
| Admin de vídeos | Backend/admin web | — | Operação interna | **NÃO APLICÁVEL AO ANDROID** |
| Admin de conteúdo e analytics | `/app/admin/conteudo`, `/app/admin/analytics` | — | Operação interna | **NÃO APLICÁVEL AO ANDROID** — apenas ADMIN web |
| Termos/privacidade | Sim | Link externo | Conteúdo legal | **NÃO APLICÁVEL AO ANDROID** |

## Itens ainda não concluídos

1. **Google login nativo** — bloqueado por credenciais OAuth (client IDs Android/web)
   e configuração do Google Cloud. O backend já aceita o ID token.
2. **Push real** — infraestrutura pronta; falta Firebase/EAS/service account.
3. **Vídeo privado** — o catálogo público está reproduzindo; upload privado
   continua dependente de Supabase service role e bucket privado.
4. **Aparelho físico** — validação feita no AVD; ADB segue sem hardware.

## Evidências

- `mobile/docs/evidence/m11/` — vídeo real, catálogo e validação no AVD.
- `backend/src/main/java/.../videos/PublicVideoCatalog.java` — catálogo real.
- `backend/src/test/java/.../videos/PublicVideoCatalogTest.java` — 3 testes.
- `mobile/tests/` — deep links, auth, API client, quiz gate.
