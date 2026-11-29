# Evidências M09 — produção, simuladores e beta

**Data:** 29/11/2026
**Backend:** `https://invest-facil.onrender.com`
**Frontend:** `https://invest-facil-beige.vercel.app`

## 1. Vídeo real e Storage — BLOCKED parcialmente

- Vídeo real confirmado no bucket público `module01-videos`:
  `module-01/o-que-e-dinheiro-v10.mp4` → **HTTP 200**, `video/mp4`,
  13.295.736 bytes.
- Arquivos locais reais também existem no projeto de vídeo (não foram alterados).
- O endpoint autenticado `/api/v1/content/lessons/{slug}/video` continua **404**
  para as aulas testadas: não há registros em `video_assets` em produção.
- Não há service role/bucket privado nem sessão Supabase CLI disponível.
- Por isso não foi possível publicar mídia privada nem validar o fluxo completo
  vídeo → fichas → quiz → XP. Nenhum vídeo fictício foi usado.
- Ação única: autenticar Supabase e configurar bucket privado/service role no
  Render; depois registrar os ativos reais.

## 2. Simulador CDI/Selic/Renda Fixa — PASS

Backend:

- endpoint `POST /api/v1/simulator/fixed-income/calculate`;
- produtos CDI, Selic, poupança, CDB e Tesouro Selic;
- valor inicial, aportes, prazo, taxa anual, percentual do CDI, inflação e custos;
- juros compostos com taxa efetiva mensal;
- tributação regressiva estimada para CDB/Tesouro;
- poder de compra estimado;
- série mensal, premissas explícitas e disclaimer;
- nenhuma taxa de mercado inventada: taxa informada manualmente e identificada.

Testes: `FixedIncomeServiceTest` com **4/4** casos matemáticos; backend total
**97/97**.

Website:

- `/app/renda-fixa` publicado (**200**);
- formulário de premissas, resultado bruto/líquido, impostos, poder de compra,
  premissas e tabela de evolução.

Mobile:

- `src/app/renda-fixa.tsx` com o mesmo contrato e resultados;
- acesso em Perfil → Renda fixa e CDI;
- typecheck e **36/36** testes.

## 3. Metas financeiras (M08) — mantidas

- API `/goals`, website `/app/metas` e mobile `/metas` seguem publicados.
- Produção validou R$ 500/1.000 (50%) e limpeza de conta.
- 93 testes + 4 novos = **97/97**.

## 4. Push/Firebase/EAS — BLOCKED

- Sem sessão EAS/Firebase, sem `google-services.json` ou projeto EAS.
- Backend de notificações publicado; endpoint de teste enfileira, mas não há
  entrega real.
- Ação única: autenticar `eas-cli`/`firebase-tools`, criar/reutilizar projeto,
  configurar service account apenas no Render e validar token + recebimento.

## 5. Paper Trading / observabilidade / beta — PENDING

- Paper Trading não foi implementado neste ciclo.
- Observabilidade continua com health, traceId e logs estruturados existentes;
  não foi adicionado APM pago.
- AAB 0.7.0 gerado; listing/Data Safety/classificação e teste físico continuam
  pendentes.
- Celular físico ainda não aparece no ADB.

## 6. Artefatos 0.7.0

| Artefato | Tamanho | SHA-256 |
|---|---:|---|
| `mobile/artifacts/investfacil-m09-arm64-release.apk` | 34.479.401 B | `EFE7741E6E7302AC763C93B432097D502A57F243641D1B89D59661E82CE0FF57` |
| `mobile/artifacts/investfacil-m09-universal-release.apk` | 59.011.042 B | `3646563D9B4C792BA2F0F87EE7D5E64A3DABF899231F3C24B658B028E72062A6` |
| `mobile/artifacts/investfacil-m09-release.aab` | 41.606.399 B | `67B0768FA061258354E64C8E301C7DD291FB8B121F59CDD0A8BA22C35F618A33` |

- `versionName=0.7.0`, `versionCode=7`.
- `zipalign -P 16` e assinatura de upload verificados.
- App Links mantidos `verified`.

## 7. Produção

- OpenAPI: **55 paths**, com `/api/v1/simulator/fixed-income/calculate`.
- Website `/app/renda-fixa` → **200**.
- Teste real autenticado:
  - CDI 100%, R$ 1.000, 12 meses, 12% a.a. → bruto/líquido **R$ 1.120,00**;
  - CDB, R$ 1.000, 12 meses, 12% a.a., custos R$ 10 → imposto **R$ 24,00**, líquido **R$ 1.086,00**;
  - conta de teste removida ao final.
- Frente de vídeo/push continua bloqueada por credenciais; ver seções 1 e 4.

