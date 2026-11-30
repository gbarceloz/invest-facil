# M12 — Play Console: estado e passos exatos

**Status:** BLOCKED — nenhuma sessão autenticada no ambiente.

## Evidência da verificação

- `https://play.google.com/console` redireciona para o site institucional
  `google.play/business/`; não abre o console da conta.
- `https://console.cloud.google.com/` abre a tela “Faça login”.
- `npx eas-cli whoami` → `Not logged in`.
- Firebase CLI não instalado; `google-services.json` ausente.

Não foi criada conta, não foi feito pagamento e não foi solicitada senha.

## Ação humana necessária

1. Abrir o navegador no computador do responsável.
2. Entrar em `https://play.google.com/console` com a conta de desenvolvedor
   existente (pessoal ou organização).
3. Se ainda não houver conta, o responsável decide sobre criação e pagamento
   único; a M12 não cria.
4. Autorizar 2FA quando solicitado.
5. Informar apenas o **tipo de conta** e a **data de criação** (sem senha).

## O que verificar no console

- [ ] Nome legal/titular e verificação de identidade.
- [ ] Application ID `br.com.investfacil.app` já existe?
- [ ] Track de teste fechado.
- [ ] Assinatura de app (Play App Signing) e upload key.
- [ ] Política de privacidade URL.
- [ ] Data Safety.
- [ ] Financial features.
- [ ] Classificação de conteúdo.
- [ ] Público-alvo e conteúdo.
- [ ] Anúncios (não).
- [ ] Acesso ao app para revisores (conta de teste descartável).
- [ ] Requisito de 12 testadores/14 dias, se conta pessoal nova.

## Track sugerido

- Nome: `beta-fechado-1.0.0`
- País: Brasil
- Testadores: e-mails/Google Group consentidos
- Build: AAB 1.0.0 (versionCode 10)
- Feedback: `investfacilexperients@gmail.com`

## Regra de testadores

Contas pessoais criadas após 13/11/2023 podem exigir 12 testadores inscritos
por 14 dias contínuos antes de solicitar produção. Contas organizacionais ou
mais antigas podem ter regra diferente. Confirmar no console; não simular
testadores nem declarar 14 dias sem evidência.

Referência:
https://support.google.com/googleplay/android-developer/answer/14151465

## O que a M12 preparou

- AAB assinado e targetSdk 36.
- Listing, Data Safety, Financial Features e beta kit.
- Rota web de exclusão.
- Testes e evidências.

## O que falta

Somente a autenticação/ações humanas acima, além de testadores reais e
aprovação explícita para publicar.
