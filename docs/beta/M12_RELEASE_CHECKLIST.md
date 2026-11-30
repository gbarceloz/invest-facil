# M12 — Checklist de release candidate 1.0.0

**Data:** 29/11/2026
**Base:** `origin/main` `07fd113` + M12
**Status:** AAB 1.0.0 RC gerado e assinado; **publicação na Play BLOCKED**.

## AAB 0.9.0 — inspeção da base

| Item | Valor | Status |
|---|---|---|
| Arquivo | `mobile/artifacts/investfacil-m11-release.aab` | OK |
| Tamanho | 42.078.398 bytes | OK |
| SHA-256 | `5EA14C56ECEF92B1640E3BE9A3A28B4EAC595653C3750B1A3BC322B3D0E8F5DE` | OK |
| Package | `br.com.investfacil.app` | OK |
| versionName / Code | `0.9.0` / `9` | OK (base) |
| minSdk | 24 | OK |
| targetSdk | **36** (Android 16) | OK |
| ABIs | arm64-v8a, x86_64 | OK |
| Assinatura | CN=Invest Facil; SHA-256 `80:F0:AE:...:FA:55` | OK |
| App Links | `assetlinks.json` HTTP 200 | OK |
| Credenciais | nenhuma service role no bundle | OK |
| Permissões | CAMERA/RECORD_AUDIO presentes na 0.9.0 | removidas na 1.0.0 |

## RC 1.0.0 — artefatos finais

| Item | Valor | Status |
|---|---|---|
| AAB | `mobile/artifacts/investfacil-m12-release.aab` | OK |
| AAB bytes | 42.078.651 | OK |
| AAB SHA-256 | `9FC2DF010031C7759399FFEC6A397CDE8C1A820C6D37B07B6953A1CCFD6D6C7D` | OK |
| Universal APK | `mobile/artifacts/investfacil-m12-universal-release.apk` | OK |
| Universal bytes | 59.261.349 | OK |
| Universal SHA-256 | `2D5135552FC3A3877C7636F8568592AD36FF8D094F83B0B158063B6707322EB0` | OK |
| ARM64 APK | `mobile/artifacts/investfacil-m12-arm64-release.apk` | OK |
| ARM64 bytes | 34.729.708 | OK |
| ARM64 SHA-256 | `9A022B667B2BEC77548A8268D2478541B96A3A7820CAF62797F53900715FD30C` | OK |
| versionName / Code | `1.0.0` / `10` | OK |
| Package | `br.com.investfacil.app` | OK |
| minSdk / targetSdk | 24 / **36** | OK |
| ABIs | arm64-v8a, x86_64 | OK |
| Permissões | sem CAMERA, RECORD_AUDIO ou armazenamento externo | OK |
| Assinatura | CN=Invest Facil; SHA-256 `80:F0:AE:...:FA:55` | OK |
| `zipalign -P 16` | universal e arm64 | OK |
| 16 KB ELF | LOAD align `0x4000` em libs arm64 | OK |
| Segredos | nenhum `service_role`, private key, `AIza` ou PAT | OK |
| App Links | `pm get-app-links` verified + rotas novas | OK |

## Funcional e políticas

- [x] Backend 111/111 (`mvn test`).
- [x] Frontend 48/48 + `npm run build`.
- [x] Mobile 37/37 + `tsc --noEmit`.
- [x] Exclusão web `/excluir-conta` testada com conta descartável.
- [x] Token antigo revogado (401) e login após exclusão (404).
- [x] 8 vídeos EXTERNAL 200 + Range 206 + poster/VTT 200.
- [x] Aula 07 atualizada para v3 (106 s) no website/backend; app via API.
- [x] HTTPS App Link da aula abre o player no AVD.
- [x] Custom scheme e App Links novos no AAB final.
- [x] Instalação, cold start e smoke final no AVD.
- [x] Capturas de listing (dashboard, metas, renda fixa, paper, aula).
- [x] Data Safety revisado (`M12_DATA_SAFETY.md`).
- [x] Financial Features revisado (`M12_FINANCIAL_FEATURES.md`).
- [x] Listing e textos revisados (`M12_LISTING.md`).
- [x] Kit do testador, convite e feedback.
- [x] CI `main` success (run `46334200536`).
- [ ] Track fechado criado no Play Console.
- [ ] Testadores reais inscritos.
- [ ] Período mínimo de teste cumprido, se aplicável.
- [ ] Teste em aparelho físico.
- [ ] Aprovação explícita para publicar.

## P0/P1/P2

- **P0:** nenhum identificado.
- **P1 corrigido e retestado:** deep links custom scheme e prefixos App Link novos.
- **P1 bloqueado:** teste em hardware físico (ADB sem dispositivo).
- **P2:** cold start de ~7 s com Render Free hibernando; PSS 127–157 MB.

## Bloqueios externos

1. **Play Console:** sem sessão autenticada; conta/tipo/data não confirmados.
2. **Google OAuth:** web abre o Google; login completo sem credencial de teste;
   Android nativo não implementado.
3. **Push:** sem EAS/Firebase/service account.
4. **Vídeo privado:** sem Supabase service role/bucket privado.
5. **Hardware físico:** ADB sem dispositivo.
6. **Publicação:** não autorizada; AAB não enviado.

## Critérios para promover 1.0.0 a produção

- Nenhum P0/P1 aberto.
- Track fechado com pelo menos um ciclo de feedback.
- Data Safety e Financial Features aceitos pelo Play.
- Listing/classificação/privacidade aprovados.
- Teste em pelo menos um aparelho físico, além do AVD.
- Aprovação do responsável.
