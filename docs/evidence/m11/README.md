# Evidências M11 — mobile no repositório, paridade e vídeos reais

**Data:** 29/11/2026
**Integração inicial:** `bffe028` · **estado validado:** `82d94c3`
**Versão Android:** 0.9.0 (versionCode 9)

## 1. Mobile versionado no repositório principal

- `mobile/` integrado em `main` com 193 arquivos: rotas, componentes, hooks,
  serviços, API client, estado, autenticação, player, assets, fontes, testes,
  documentação, `app.json`, `eas.json`, `package.json` e lockfile.
- `node_modules/`, `android/`, `ios/`, `dist/`, `.expo/` e `artifacts/` ficam
  fora do Git.
- `google-services.json`, keystores e `.env` são ignorados.
- Build reproduzível documentado em `mobile/README.md`.

## 2. Catálogo real de vídeos (bucket público existente)

Fonte: `https://asxtzihbzwofbcxeoevv.supabase.co/storage/v1/object/public/module01-videos/module-01`
Mesma base usada pelo website (`NEXT_PUBLIC_VIDEO_BASE_URL`), revisões
confirmadas no bundle de produção.

| Aula | Arquivo | Bytes | Duração |
|---|---|---:|---:|
| o-que-e-dinheiro | `o-que-e-dinheiro-v12.mp4` | 12.105.877 | 65,292 s |
| por-que-o-dinheiro-tem-valor | `por-que-o-dinheiro-tem-valor-v4.mp4` | 13.512.432 | 68,376 s |
| como-o-dinheiro-surgiu | `como-o-dinheiro-surgiu-v3.mp4` | 18.595.171 | 82,000 s |
| o-que-e-inflacao | `o-que-e-inflacao-v5.mp4` | 13.214.825 | 73,600 s |
| por-que-100-hoje-nao-vale-o-mesmo-no-futuro | `por-que-100-hoje-nao-vale-o-mesmo-no-futuro-v3.mp4` | 12.806.468 | 64,633 s |
| o-que-e-poder-de-compra | `o-que-e-poder-de-compra-v3.mp4` | 15.622.003 | 67,333 s |
| o-que-sao-juros | `o-que-sao-juros-v1.mp4` | 16.680.098 | 70,000 s |
| juros-simples-vs-compostos | `juros-simples-vs-compostos.mp4` | 17.824.724 | 86,800 s |

Todos os 8 MP4s, posters `.jpg` e legendas `.vtt` responderam HTTP 200.
Requisição `Range: bytes=0-1023` retornou **206 Partial Content** com
`Content-Range: bytes 0-1023/12105877`.

O backend registra esses ativos em `video_assets.external_url` via
`PublicVideoSeeder`, sem service role no app. O player prioriza a URL pública
e só usa URL assinada para ativos privados.

## 3. Player Android

- `expo-video` com controles nativos: play, pause, seek, tempo, duração,
  tela cheia, volume do sistema, buffer e retry.
- Retomada: posição salva em `lesson_video_progress` no background/saída e
  devolvida em `LessonStatus.videoPositionSeconds`.
- URL renovada por consulta ao backend; erros têm retry e mensagem.
- Aula sem vídeo continua com o placeholder editorial.

## 4. Validação no AVD — PASSOU

APK 0.8.0 (player existente) contra o backend M11:

- `GET /api/v1/content/lessons/o-que-e-dinheiro/video` → **200**,
  `source=EXTERNAL`, URL `...o-que-e-dinheiro-v12.mp4`, duração 65 s.
- Player abriu com duração **01:05**, reproduziu o vídeo real, avançou para
  00:34 e 00:58 e chegou ao fim.
- Ao terminar, o botão mudou para **“Fazer quiz · +30 XP”** e as 3 fichas
  ficaram disponíveis — o quiz não foi liberado por abrir o player.
- Quiz 3/3: **“AULA CONCLUÍDA”**, **+80 XP** (50 da aula + 30 do quiz).
- Os 8 endpoints do Módulo 01 retornam `EXTERNAL` com o arquivo e duração
  corretos.
- Capturas em `screens/`.

A retomada foi validada no APK 0.9.0: após assistir 3 s da aula de inflação
e sair, o backend registrou `videoPositionSeconds=3`; ao reabrir, o player
começou em **00:03 / 01:14**. O AVD não substitui aparelho físico.


Avatar: upload nativo multipart (`UploadTask` do expo-file-system) confirmado
no AVD com a mensagem "Foto de perfil atualizada". A URL relativa retornada
pela API passou a ser resolvida contra `EXPO_PUBLIC_API_URL` no build final.
Remoção de avatar usa `DELETE /api/v1/users/me/avatar`.

## 5. Testes

- Backend: **111/111** (inclui `PublicVideoCatalogTest` e RLS/Flyway V18).
- Mobile: **36/36** + TypeScript sem erros.
- Frontend: **47/47** + build Next.js.
- AVD: vídeo real, pausa/seek nativos, conclusão, quiz 3/3, +80 XP,
  retomada em 00:03, avatar multipart e cold start.

## 6. Artefatos 0.9.0

| Artefato | Bytes | SHA-256 |
|---|---:|---|
| arm64 APK | 34.729.200 | `362B129E59D6F908BC63B64EBC1D3DAFF21D845C9B6BF5445B3439650C9913B7` |
| universal APK | 59.260.841 | `8158355C0582F64B489F4547546B8B536DFC41DF63B8010B919D8E88F6B327CC` |
| AAB | 42.078.398 | `5EA14C56ECEF92B1640E3BE9A3A28B4EAC595653C3750B1A3BC322B3D0E8F5DE` |

- `versionName=0.9.0`, `versionCode=9`, label `Invest Fácil`.
- `zipalign -P 16` e assinatura de upload verificados no APK e no AAB.
- Instalado e validado no AVD; o AAB não foi publicado na Play Store.

O website mantém o mapa de revisões como fonte de publicação do Módulo 01 e
consulta `GET /api/v1/content/lessons/{slug}/video` como fallback. Um teste de
contrato compara as revisões do website com `PublicVideoCatalog` e falha o CI
quando o backend não espelha a mesma mídia. Assim o Android recebe a mesma
referência sem duplicar URLs no cliente.

## 7. Produção final (29/11/2026)

- Backend Render: **UP**, OpenAPI **59 paths**, schema
  `FixedIncomePoint` separado de `Point`.
- Os **8** endpoints de vídeo respondem 200 com as revisões atuais, incluindo
  `o-que-e-poder-de-compra-v3.mp4` e `o-que-sao-juros-v1.mp4`.
- Paper trading: carteira do AVD persiste (`paper_portfolios=1`).
- Renda fixa: CDI 100% / 12 meses / 12% a.a. continua **R$ 1.120,00**,
  prazo 365 dias.
- Website: `/app/aprender/aula/o-que-e-dinheiro` 200; bundle de produção
  contém a revisão `v2` da aula 06 e o player web reproduziu o MP4 `v12`
  (`duration=65.292`, `readyState=4`).
- App Links: `/.well-known/assetlinks.json` 200.
