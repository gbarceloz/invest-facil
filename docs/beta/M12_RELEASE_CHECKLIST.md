# M12 — Checklist de release candidate 1.0.0

**Data:** 29/11/2026
**Status geral:** **RC técnica pronta; publicação Play BLOCKED.**

## AAB 0.9.0 — inspeção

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

## RC 1.0.0

- [ ] AAB gerado com versionName 1.0.0 / versionCode 10.
- [ ] targetSdk 36 confirmado no manifesto do AAB final.
- [ ] CAMERA e RECORD_AUDIO ausentes no manifesto final.
- [ ] `zipalign -P 16` verificado no APK.
- [ ] Assinatura do APK/AAB verificada.
- [ ] SHA-256 dos três artefatos registrados.
- [ ] Instalação e smoke test no AVD.
- [ ] Player, retomada, quiz, metas, renda fixa e paper trading.
- [ ] `/excluir-conta` web testado com conta descartável.
- [ ] App Links verificados.
- [ ] Backend 111/111; frontend 47/47; mobile 36/36.
- [ ] Data Safety revisado (`M12_DATA_SAFETY.md`).
- [ ] Financial Features revisado (`M12_FINANCIAL_FEATURES.md`).
- [ ] Listing e screenshots revisados.
- [ ] Track fechado criado no Play Console.
- [ ] Testadores reais inscritos, se aplicável.
- [ ] Período mínimo de teste cumprido, se aplicável.
- [ ] Aprovação explícita para publicar.

## Bloqueios externos

1. **Play Console:** sem sessão autenticada; conta/tipo/data não confirmados.
2. **Google OAuth:** sem client IDs/consent.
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
