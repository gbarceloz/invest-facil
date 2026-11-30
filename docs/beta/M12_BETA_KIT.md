# M12 — Kit do beta fechado

**Produto:** Invest Fácil
**Versão:** 1.0.0 RC (versionCode 10)
**Público:** maiores de 18 anos, iniciantes em finanças, Brasil.

## Objetivo

Validar a experiência real de educação financeira, vídeos, metas, simuladores
e Paper Trading em aparelhos variados, sem dinheiro real. O beta procura
crashes, perda de dados, falhas de login, cálculos errados, problemas de vídeo,
confusão de interface e telas sem ação.

## Entrada no teste fechado

Quando a conta de desenvolvedor estiver autenticada:

1. Criar o app no Play Console com o pacote `br.com.investfacil.app`.
2. Criar track **Closed testing** `beta-fechado-1.0.0`.
3. Enviar o AAB 1.0.0 RC.
4. Adicionar apenas testadores que consentiram, por lista de e-mails ou Google
   Group.
5. Compartilhar o link de opt-in oficial.
6. O testador instala pela Play Store; não distribuir AAB/APK publicamente.

Se a conta for **pessoal criada após 13/11/2023**, a regra vigente pode exigir
**12 testadores inscritos por 14 dias contínuos** antes de produção. Contas
organizacionais ou mais antigas podem ter outra regra. Confirmar no Play
Console antes de prometer datas. Não simular testers.

Referência:
https://support.google.com/googleplay/android-developer/answer/14151465

## Instalação alternativa (diagnóstico)

Somente para o responsável técnico:

```powershell
adb install -r investfacil-m12-universal-release.apk
adb shell dumpsys package br.com.investfacil.app | Select-String versionName
```

Esperado: `versionName=1.0.0`, `versionCode=10`. O APK universal é maior; o
ARM64 é para aparelhos ARM64.

## Roteiro de teste (30–40 min)

1. **Cadastro e onboarding** — criar conta descartável, concluir as 5 etapas.
2. **Login e recuperação** — sair, entrar, testar “esqueci a senha”.
3. **Dashboard** — conferir próxima aula, XP, saúde financeira e atalhos.
4. **Metas** — criar meta, aportar, retirar, pausar, retomar e excluir.
5. **Aulas e vídeos** — abrir aula 1, reproduzir, pausar, avançar e sair.
6. **Quiz e fichas** — concluir vídeo, responder quiz, conferir XP.
7. **Renda fixa** — CDI 100% / 12 meses / 12% a.a. → R$ 1.120,00.
8. **Paper Trading** — criar carteira, comprar, vender, conferir histórico.
9. **Perfil e segurança** — nome, avatar, sessões, MFA (se possível).
10. **Exclusão** — app e website `/excluir-conta`; confirmar que o login antigo
    falha.

## O que registrar em cada problema

- aparelho e versão do Android;
- versão do app (1.0.0 / 10);
- tela e passos;
- resultado esperado e observado;
- print/vídeo;
- horário aproximado;
- se havia Wi-Fi ou dados móveis.

Não enviar senha, token, código MFA, CPF ou dados financeiros reais.

## Canal de feedback

- E-mail de suporte/privacidade: `investfacilexperients@gmail.com`.
- Assunto sugerido: `[Beta 1.0.0] <resumo>`.
- Para bugs: usar o modelo `docs/beta/M12_FEEDBACK_TEMPLATE.md`.
- Para dúvidas de privacidade/LGPD: mesmo e-mail, assunto `LGPD`.

Canal formal (Google Form/Discord) pode ser criado pelo responsável; não foi
criado nesta missão para não inventar link ou conta.

## Saída e exclusão

- Sair do teste: remover a conta Google da lista de testadores no Play Console
  ou desinstalar o app.
- Excluir dados: Perfil → Excluir minha conta ou
  `https://invest-facil-beige.vercel.app/excluir-conta`.
- Se perdeu o acesso: solicitar exclusão por e-mail; não enviar senha.

## Critérios para encerrar o beta

- Nenhum P0 aberto.
- P1 críticos resolvidos ou com mitigação aprovada.
- Pelo menos um ciclo de feedback respondido.
- Período mínimo do track cumprido, se aplicável.
- Revisão final de Data Safety, Financial Features e privacidade.
