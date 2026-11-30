# M12 — Financial Features Declaration (análise)

**Data:** 29/11/2026
**Produto:** Invest Fácil (`br.com.investfacil.app`)
**Status:** análise concluída; formulário **não submetido** (sem sessão no Play Console).

## Referências oficiais

- Financial features declaration:
  https://support.google.com/googleplay/android-developer/answer/13849271
- Financial Services policy:
  https://support.google.com/googleplay/android-developer/answer/9876821
- Policy declarations API (opções do formulário):
  https://developers.google.com/android-publisher/app-store-review/policy-declarations

## O que o produto realmente faz

| Área | O que existe | Dinheiro real? | Executa ordem? | Custodia valor? |
|---|---|---|---|---|
| Educação | aulas, fichas, quiz, XP, conquistas | Não | Não | Não |
| Metas | objetivos e aportes informados pelo usuário | Não | Não | Não |
| Renda fixa | simulação CDI/Selic/CDB/Tesouro/poupança | Não | Não | Não |
| Paper Trading | carteira, compra/venda com preços públicos | **Não** — saldo fictício | **Não** | **Não** |
| Cripto | cotação informativa BTC/ETH/SOL | Não | Não | Não |
| Perfil | nome, e-mail, avatar, sessões, MFA | Não | Não | Não |

Não há conta bancária, cartão, crédito, empréstimo, câmbio, carteira cripto,
transferência, saque, custódia, corretora, execução de ordens, robo-advisor ou
recomendação individual.

## Opções do formulário e correspondência

| Opção | Aplica? | Justificativa |
|---|---|---|
| Rewards/points/frequent flyer | Não | XP e conquistas são gamificação educativa, não recompensa financeira |
| Buy now, pay later | Não | Não há crédito ou parcelamento |
| NFT sales/trading | Não | Não há NFT, carteira ou marketplace |
| Stock trading and portfolio management | **Não como serviço real** | Paper Trading é 100% fictício; não há ativos, custódia ou ordens reais |
| Crowdfunding/chit funds | Não | Não há captação ou fundos |
| Prediction markets | Não | Não há apostas ou mercados de previsão |
| Other | **Sim (recomendado)** | Educação financeira com simuladores e paper trading fictício, além de informação educativa de cripto |
| “Meu app não oferece funcionalidades financeiras” | **Não recomendado** | O produto contém simulação de carteira, compra/venda fictícia e cotações; a leitura conservadora é declarar “Other” |

## Resposta recomendada para “Other”

> Aplicativo de educação financeira. Oferece trilhas, metas e simuladores
> educativos de renda fixa. O Paper Trading permite comprar e vender ativos
> apenas com saldo fictício e cotações públicas informativas; nenhuma ordem,
> conta, custódia, transferência ou operação financeira real é executada. Não
> há recomendação individual de investimento, crédito, empréstimo, câmbio,
> carteira cripto ou NFT. As cotações de criptomoedas são apenas informativas.

## Licenças e documentação adicional

- Nenhuma licença financeira é exigida para esta operação, pois não há produto
  financeiro real, captação, crédito, câmbio ou custódia.
- Nenhum documento de empréstimo pessoal se aplica.
- Se o revisor classificar o Paper Trading como “portfolio management” ainda
  assim não há gestão de dinheiro real; a descrição “Other” deve deixar isso
  explícito.
- A declaração deve ser coerente com listing, política de privacidade e telas
  que exibem “dinheiro fictício”.

## Pendências antes de submeter

1. Login no Play Console com a conta de desenvolvedor real.
2. Confirmar Application ID e track.
3. Revisar o texto “Other” com responsável legal.
4. Submeter e aguardar revisão; não publicar automaticamente.
