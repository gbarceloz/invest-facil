# Evidências M03 — build nativo Android

**Data:** 25/11/2026
**Host:** Windows 10 Pro 19045, 32 GB RAM, 28 CPUs lógicas, 187 GB livres.
**Objetivo:** instalar o toolchain Android, compilar/executar o app React Native,
validar a jornada real no emulador e gerar APKs.

## 1. Ambiente

| Item | Valor |
|---|---|
| JDK | Microsoft OpenJDK 21.0.12.1 (`C:\Users\gabri\.jdks\ms-21.0.12.1`) |
| Android SDK | `C:\Users\gabri\AppData\Local\Android\Sdk` |
| platform-tools | 37.0.3 |
| emulator | 37.3.10 |
| Plataforma | android-37.0 |
| Build-tools | 37.0.0 (36.0.0 instalado automaticamente pelo Gradle) |
| NDK | 27.1.12297006 |
| CMake | 3.22.1 |
| Gradle | 9.4.1 |
| compileSdk / targetSdk / minSdk | 37 / 36 / 24 |
| AVD | `InvestFacil_Android` — Pixel 7, Android 16 (API 36), x86_64, 4 GB RAM |
| Aceleração | WHPX instalado e utilizável (`emulator -accel-check` = 0) |
| Resolução | 1080×2400, densidade 420 |

Backend real via Docker Compose (PostgreSQL 17 + Spring Boot) em `localhost:8081`
e `localhost:8082`; site Next.js em `localhost:3000`; Metro em `localhost:8083`.
O override local `docker-compose.override.yml` (ignorado pelo git) apontou
`VIDEO_DEMO_URL` para um MP4 público de 10 s e publicou a API também em 8082.

## 2. Build

O worktree longo (`C:\Users\gabri\.local\share\opencode\worktree\...`) estourou
o limite de 260 caracteres do CMake/Ninja no Windows 10 sem `LongPathsEnabled`.
`subst X:` não resolveu porque o CMake usa o caminho real. A solução foi uma
cópia real curta em `C:\IFM` e staging do CMake em `C:/b`:

```gradle
// C:\IFM\android\app\build.gradle
android {
    externalNativeBuild {
        cmake {
            buildStagingDirectory = file('C:/b')
        }
    }
}
```

```powershell
# debug (APK depende do Metro)
cd C:\IFM\android
.\gradlew.bat app:assembleDebug -PreactNativeDevServerPort=8083 `
  -PreactNativeArchitectures=x86_64 --no-daemon

# release standalone (JS embutido; assinatura debug; cleartext para API local)
.\gradlew.bat app:assembleRelease -PreactNativeArchitectures=x86_64 --no-daemon
```

Resultados: debug **BUILD SUCCESSFUL em 3m**; release **BUILD SUCCESSFUL em
4m33s** (a primeira tentativa falhou com 261 caracteres em `RelWithDebInfo` e
foi corrigida com o staging `C:/b`).

### APKs gerados

| Artefato | Tamanho | SHA-256 |
|---|---:|---|
| `mobile/artifacts/investfacil-m03-debug.apk` | 82.792.380 B (79,0 MiB) | `C043902B6A8A390AEA6E9D8219327880A5A120341032406548D3CC6055991075` |
| `mobile/artifacts/investfacil-m03-release-test.apk` | 35.434.239 B (33,8 MiB) | `C78B2E70BAB80342E9AE5FCEDBF602A30CA676C5B3939ECA21D9717009FC187D` |

- `package`: `br.com.investfacil.app`; `versionName`: `0.1.0`; `versionCode`: 1.
- ABI: somente `x86_64` (emulador).
- Release: `assets/index.android.bundle` com 4.369.172 B; assinado com
  certificado **Android Debug** (`CN=Android Debug`, SHA-256
  `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`).
- Debug: sem bundle embutido (carrega do Metro em `10.0.2.2:8083`).
- Release: `usesCleartextTraffic=true` para acessar `http://10.0.2.2:8081`.
  **Artefato de teste; não promover para produção.**

## 3. Jornada validada no emulador

1. `adb install -r app-debug.apk`; Metro compilou 3.677 módulos (40 s no
   primeiro bundle).
2. Login real com conta de teste `sync-...@example.com` (sem credenciais neste
   documento). Dashboard: **310 XP, nível 2, 2 missões, 4/7 conquistas** e
   próxima aula `reserva-de-emergencia`.
3. `am force-stop` + `am start`: o app reabriu direto no dashboard, provando a
   persistência do refresh token no SecureStore.
4. Aula 3 aberta; player `expo-video` carregou o MP4 (duração 00:10) e
   reproduziu até 00:04/00:10 antes da captura.
5. “Concluir aula”: **+50 XP**, status `CONCLUÍDA`, mapa passou a **3 de 31**.
6. Quiz 2 questões: alternativa B nas duas; resultado **2/2, 100%, +30 XP**.
7. Dashboard final: **490 XP, nível 2, 3 missões, 5/7 conquistas** e próxima aula
   `inflacao-poder-de-compra`.
8. API `GET /api/v1/progress/summary` + `/gamification/summary`:
   `xp=490, completed=3, total=31, level=Explorador, achievements=5/7,
   next=inflacao-poder-de-compra`.
9. Site Next.js com a mesma conta: **490 XP, 3 missões, 100% quiz, 5 conquistas**
   e a mesma próxima aula.
10. Release standalone: Metro parado, app desinstalado, release instalado,
    login refeito sem bundler; dashboard 490 XP; force-stop/reabertura manteve a
    sessão; aula 4 abriu e o vídeo reproduziu até 00:05/00:10 no release.

## 4. Screenshots

| Arquivo | Evidência |
|---|---|
| `aula.png` | aula 3 com player carregado e CTA “Concluir aula” |
| `aula-play.png` | player com Big Buck Bunny carregado (00:00/00:10) |
| `video-em-reproducao.png` | vídeo em reprodução (00:04/00:10, botão pausar) |
| `aula-concluida.png` | aula concluída, +50 XP e CTA do quiz |
| `quiz-q1.png` | questão 1, alternativa B selecionada |
| `quiz-q2.png` | questão 2, 1 de 2 respondidas |
| `quiz-resultado.png` | resultado aprovado, 2/2, 100%, +30 XP |
| `dashboard-490.png` | dashboard nativo após aula + quiz: 490 XP, 3 missões, 5/7 |
| `release-dashboard-490.png` | dashboard no APK release standalone, sem Metro |
| `release-persistencia.png` | release após force-stop, sessão preservada |
| `release-aula.png` | aula 4 aberta no release standalone, player carregado |
| `release-video.png` | vídeo em reprodução no release (00:05/00:10) |
| `site-490.png` | site Next.js com o mesmo 490 XP, 3 missões e 5 conquistas |

## 5. Revalidação nativa (26/11/2026)

Após a M04, o ambiente foi auditado e o APK **M03 release-test** foi instalado
novamente no AVD `InvestFacil_Android` para confirmar que o artefato e o
ambiente continuam funcionais:

- SDK/JDK/ADB/emulator/AVD presentes; `adb devices` reconheceu o emulador.
- APK M03 instalado; login real com a conta de teste.
- Dashboard reabriu com **490 XP, nível 2, 3 missões, 5/7 conquistas**.
- Force-stop + reabertura manteve a sessão via SecureStore.
- Aula “Inflação e poder de compra” abriu; player reproduziu **00:05/00:10**.

Screenshots: `dashboard-m03-revalidado.png`, `persistencia-m03-revalidada.png`,
`aula-m03-revalidada.png`, `video-m03-revalidado.png`. A validação usa o APK
M03 (não o APK M04) e o backend local; não substitui teste em hardware físico.

## 5. Verificações finais

- `npm run typecheck` — passou (TypeScript sem erros).
- `npm test -- --runInBand` — **24 testes / 5 suítes**, 0 falhas.
- `apksigner verify` — release assinado com certificado Android Debug (V2).
- `aapt dump badging` — `br.com.investfacil.app`, versionName 0.1.0,
  minSdk 24, targetSdk 36, native-code `x86_64`.
- Release contém `assets/index.android.bundle` (4.369.172 B); debug não contém
  bundle, por design.

## 6. Limitações e riscos

- APK release usa **keystore debug**, `usesCleartextTraffic=true` e somente
  `x86_64`; não serve para loja nem dispositivo ARM.
- Sem dispositivo físico: câmera, armazenamento externo, push, deep links e
  performance real ainda não foram exercitados.
- O vídeo validado é um MP4 público de 10 s; a URL assinada de produção e sua
  renovação continuam sem teste de mídia real.
- O primeiro boot do debug depende do Metro; o release remove essa dependência.
- O backend/test data usam conta descartável; nenhuma credencial real foi
  registrada nas evidências.
