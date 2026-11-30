# Guia de instalação — beta fechado 0.8.0

## Arquivos

- `investfacil-m10-universal-release.apk` — instalação em emulador ou aparelho
  (inclui ARM64 e x86_64);
- `investfacil-m10-arm64-release.apk` — menor, para aparelhos ARM64;
- `investfacil-m10-release.aab` — envio futuro à Play Store.

Hashes em `mobile/docs/evidence/m10/build-summary.txt`.

## Instalação por sideload (beta interno)

1. Transferir o APK para o Android (USB, Drive ou link privado).
2. Permitir instalação de apps desconhecidos para o app de arquivos/navegador.
3. Abrir o APK e confirmar.
4. Iniciar o app e criar conta ou entrar.
5. Concluir o onboarding.

Requisitos: Android 7.0+ (minSdk 24), conexão HTTPS.

## Verificação

```powershell
adb install -r investfacil-m10-universal-release.apk
adb shell dumpsys package br.com.investfacil.app | Select-String versionName
```

Esperado: `versionName=0.8.0`, `versionCode=8`.

## Roteiro de teste

1. Criar conta descartável e concluir onboarding.
2. Abrir Perfil → Renda fixa e CDI; simular CDI 100% por 12 meses.
3. Abrir Perfil → Paper trading; criar carteira de R$ 10.000.
4. Comprar 0,001 BTC e vender 0,0005 BTC.
5. Conferir saldo, posição, resultado e histórico.
6. Fechar e reabrir o app; a carteira deve continuar lá.
7. Testar metas financeiras.
8. Excluir a conta ao final e confirmar que o login antigo falha.

## Feedback

Registrar: aparelho, versão do Android, tela, passos, resultado esperado,
resultado observado e print. **Canal de feedback a definir pelo responsável.**

## Segurança

- Não distribuir o AAB/APK publicamente antes da aprovação.
- Não compartilhar keystore, senhas ou service role.
- O APK de release não contém `google-services.json` nesta build; push real
  continua pendente.
