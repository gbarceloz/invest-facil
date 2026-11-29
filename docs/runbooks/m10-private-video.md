# Runbook — mídia privada de vídeo (M10)

Objetivo: publicar os MP4 reais em bucket privado e registrar `video_assets`,
sem tocar no bucket público existente.

## Estado de partida (29/11/2026)

- Bucket público: `module01-videos`, objeto real
  `module-01/o-que-e-dinheiro-v10.mp4` (HTTP 200, 13.295.736 bytes).
- Produção não possui registros em `video_assets`; a API autenticada de vídeo
  responde 404.
- Não há `SUPABASE_ACCESS_TOKEN`, service role nem `DATABASE_URL` neste ambiente.
- O bucket público **não** deve ser alterado, esvaziado ou tornado privado.

## Pré-requisitos (ação do responsável, sem colar secrets no chat)

1. `supabase login` na conta proprietária do projeto.
2. `supabase projects list` e confirmar o project ref de produção.
3. Exportar no terminal local:
   - `SUPABASE_URL` (URL do projeto de produção);
   - `SUPABASE_SERVICE_ROLE_KEY` (somente local/Render, nunca no app ou Git);
   - `DATABASE_URL` (connection string do Postgres de produção, se for aplicar o SQL pela CLI).
4. Confirmar por escrito a autorização de uso dos vídeos que serão importados.

## Bucket

- Nome sugerido: `course-videos-private`.
- `public = false`.
- O script cria o bucket se ele não existir; se existir, apenas reutiliza.
- Não reutilizar `module01-videos`.

## Importação idempotente

```powershell
./scripts/media/import-private-videos.ps1 `
  -Manifest ./scripts/media/videos.example.json `
  -ConfirmAuthorization
```

O script:

1. valida URL, service role e autorização;
2. cria o bucket privado se necessário;
3. calcula SHA-256 e tamanho do arquivo local;
4. faz upload com `x-upsert: false` (não sobrescreve objeto existente);
5. em conflito, mantém o objeto e segue;
6. gera `scripts/media/out/video-assets.sql` com upsert por `lesson_id`;
7. imprime um resumo com caminho, bytes e hash.

O SQL gerado deve ser revisado e aplicado com `psql "$env:DATABASE_URL" -f ...`.
O upsert atualiza `storage_path`, `status`, `mime`, `size_bytes` e
`duration_seconds`; não remove outros registros.

## API e player

Depois do registro:

1. `GET /api/v1/content/lessons/o-que-e-dinheiro/video` com conta de teste.
2. Conferir URL assinada, expiração curta e renovação.
3. Testar retomada, erro 404/403 e expiração forçada.
4. Validar no website e no Android com a mesma conta descartável.
5. Só então executar o fluxo: vídeo → fichas → quiz → XP → conquistas.

## Critérios de aceite

- [ ] bucket privado existe e o público permanece intacto;
- [ ] objeto importado com hash/tamanho registrados;
- [ ] `video_assets` com status `PUBLISHED`;
- [ ] URL assinada funciona e expira;
- [ ] player web e Android reproduzem o MP4 real;
- [ ] fluxo educacional completo validado com conta descartável.
