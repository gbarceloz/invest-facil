# M12 — Performance e estabilidade (AVD)

**Data:** 29/11/2026
**Dispositivo:** AVD `InvestFacil_Android` (Android 17, x86_64)
**Build:** 1.0.0 RC, universal APK

## Medições

| Métrica | Resultado | Método |
|---|---:|---|
| Cold start — primeira abertura | ~7,3 s | `am start -W` (backend acordando) |
| Cold start — backend aquecido | ~4,2 s | `am start -W` |
| Memória — TOTAL PSS | ~126,6 MB | `dumpsys meminfo` |
| Memória — Java Heap | ~10,9 MB | `dumpsys meminfo` |
| Memória — Native Heap | ~40,1 MB | `dumpsys meminfo` |
| API health | ~0,8 s | `curl` |
| API market/assets | ~1,3 s | `curl` |
| API vídeo | ~1,3 s | `curl` |
| Vídeo | inicia e reproduz | expo-video, 8 vídeos |
| Dashboard | renderiza após bootstrap | captura |

## Observações

- A primeira abertura inclui o cold start do Render Free e a reidratação de
  sessão; a segunda, com backend quente, fica em ~4,2 s.
- O splash permanece até a sessão/fonte estarem prontas; não há tela branca.
- Memória PSS ~127 MB é compatível com aparelhos de entrada; monitorar no beta.
- Nenhum crash reproduzido nos fluxos de login, dashboard, metas, vídeo,
  quiz, renda fixa, paper trading, avatar e exclusão.
- O player usa buffer nativo e Range HTTP 206; sem travar a UI.
- Gráficos (SVG) renderizam sem erro de console.

## Lista P0/P1/P2

### P0

Nenhum identificado nos fluxos testados.

### P1

- Nenhum bloqueador reproduzido.
- **Observação:** push e Google OAuth continuam desabilitados; não são
  apresentados como funcionalidade pronta.

### P2

- Cold start de ~7,3 s quando o backend Free está hibernando. Mitigação:
  keepalive já existe; considerar splash/estado de carregamento mais explícito
  e/ou plano sem hibernação antes de escala.
- Textos longos em telas pequenas podem exigir scroll; não houve truncamento
  nos fluxos testados.
- Capturas de listing ainda precisam de feature graphic e revisão visual.

## Critério

P0/P1 ausentes; P2 documentado. O beta pode iniciar com monitoramento de
cold start e memória em aparelhos reais.
