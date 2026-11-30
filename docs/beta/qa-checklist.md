# Checklist de QA — 0.8.0

## Conta e sessão

- [x] cadastro e login (AVD; e-mail ainda pendente de envio real)
- [ ] login Google (quando configurado)
- [x] refresh de sessão e logout (testes automatizados)
- [x] exclusão de conta com confirmação e novo login falhando (produção, M07/M10)
- [ ] token antigo rejeitado após exclusão

## Conteúdo

- [ ] módulos e aulas abrem
- [ ] vídeo privado reproduz, retoma e renova URL (quando desbloqueado)
- [ ] fichas e quiz concluem
- [ ] XP, streak e conquistas atualizam
- [ ] deep links de aula/quiz abrem o app

## Renda fixa

- [x] CDI 100%, 12 meses, 12% a.a. → R$ 1.120,00 (produção)
- [x] CDB, 12 meses, 12% a.a., custos R$ 10 → IR 17,5% / R$ 21,00 / líquido R$ 1.089,00 (teste de integração)
- [x] resgate em 10 dias mostra IOF (produção: R$ 2,05)
- [x] 180/181/360/361/720/721 dias mudam a faixa (testes unitários)
- [x] poupança usa a regra própria (testes unitários)
- [ ] dados inválidos retornam erro claro
- [ ] website e Android mostram os mesmos valores

## Paper trading

- [x] criar carteira com saldo fictício (AVD + produção)
- [x] comprar e ver saldo/posição/preço médio (AVD + produção)
- [x] vender parcial (AVD + produção); total coberto por teste de integração
- [x] resultado realizado e não realizado (AVD + produção)
- [x] histórico com fonte e timestamp (MERCADO_BITCOIN)
- [x] operação duplicada retorna 409 (produção)
- [x] venda acima da posição e saldo insuficiente são bloqueados (produção/teste)
- [ ] cotação indisponível bloqueia a ordem
- [x] reset zera posições e preserva histórico (produção)
- [ ] website e Android mostram a mesma carteira
- [x] aviso de dinheiro fictício visível (AVD)

## Push (quando configurado)

- [ ] token registrado
- [ ] notificação de teste recebida
- [ ] deep link abre a tela correta
- [ ] preferências respeitadas
- [ ] dispositivo revogado não recebe

## Operação

- [x] `/actuator/health` 200
- [x] `/actuator/health/readiness` 200
- [x] `/actuator/metrics` 404 sem token (produção); 200 com token coberto por teste
- [ ] logs sem senha/token/service role
- [ ] App Links `verified`
- [x] assinatura e `zipalign -P 16` validados (0.8.0)

## Dispositivos

- [x] AVD sem Play Services usado para UI/paper trading; push não testado
- [ ] aparelho físico (pendente de conexão ADB)
- [ ] Wi-Fi e dados móveis
- [x] abertura a frio com sessão válida (AVD, 0.8.0 final)
- [x] nome do app e fontes na primeira pintura (AVD)
- [x] Paper trading persistiu após fechar e reabrir o app
