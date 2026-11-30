# Invest Fácil 0.8.0 — pacote de beta fechado

**Data:** 29/11/2026
**versionName:** 0.8.0 · **versionCode:** 8
**Package:** `br.com.investfacil.app`

## Artefatos

| Artefato | Arquivo |
|---|---|
| AAB | `mobile/artifacts/investfacil-m10-release.aab` |
| APK ARM64 | `mobile/artifacts/investfacil-m10-arm64-release.apk` |
| APK universal | `mobile/artifacts/investfacil-m10-universal-release.apk` |

Tamanhos e SHA-256 em `mobile/docs/evidence/m10/build-summary.txt`.

## Novidades

- Paper trading com carteira fictícia persistente, compra/venda, preço médio,
  resultado realizado/não realizado, histórico, reset e evolução.
- Renda fixa revisada: dias corridos, IR por aporte, IOF, poupança pela regra
  própria e tratamento explícito de CDI/Selic/Tesouro/prefixado.
- Fallback de cotação BRL (Mercado Bitcoin) quando Binance/câmbio estão
  indisponíveis, com fonte e timestamp por ativo.
- Observabilidade: métricas por rota e health/readiness; métricas protegidas.
- Correção de abertura a frio: rota inicial `/` passa a redirecionar para o
  dashboard em vez de cair em “página não existe”.
- Correções de consistência entre website e Android.

## Antes de publicar

- [ ] conta de desenvolvedor Google Play (não adquirida);
- [ ] listing, capturas e descrição revisados;
- [ ] Data Safety preenchido e coerente com o app;
- [ ] classificação de conteúdo;
- [ ] política de privacidade e termos publicados;
- [ ] contato de suporte definido;
- [ ] teste em aparelho físico;
- [ ] aprovação explícita do responsável.

Nada foi publicado na Play Store.
