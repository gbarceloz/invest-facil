# Checklist de QA — 0.8.0

## Conta e sessão

- [ ] cadastro, verificação de e-mail e login
- [ ] login Google (quando configurado)
- [ ] refresh de sessão e logout
- [ ] exclusão de conta com confirmação e novo login falhando
- [ ] token antigo rejeitado após exclusão

## Conteúdo

- [ ] módulos e aulas abrem
- [ ] vídeo privado reproduz, retoma e renova URL (quando desbloqueado)
- [ ] fichas e quiz concluem
- [ ] XP, streak e conquistas atualizam
- [ ] deep links de aula/quiz abrem o app

## Renda fixa

- [ ] CDI 100%, 12 meses, 12% a.a. → R$ 1.120,00
- [ ] CDB, 12 meses, 12% a.a., custos R$ 10 → IR 17,5% / R$ 21,00 / líquido R$ 1.089,00
- [ ] resgate em 10 dias mostra IOF
- [ ] 180/181/360/361/720/721 dias mudam a faixa
- [ ] poupança usa a regra própria
- [ ] dados inválidos retornam erro claro
- [ ] website e Android mostram os mesmos valores

## Paper trading

- [ ] criar carteira com saldo fictício
- [ ] comprar e ver saldo/posição/preço médio
- [ ] vender parcial e total
- [ ] resultado realizado e não realizado
- [ ] histórico com fonte e timestamp
- [ ] operação duplicada retorna 409
- [ ] venda acima da posição e saldo insuficiente são bloqueados
- [ ] cotação indisponível bloqueia a ordem
- [ ] reset zera posições e preserva histórico
- [ ] website e Android mostram a mesma carteira
- [ ] aviso de dinheiro fictício visível

## Push (quando configurado)

- [ ] token registrado
- [ ] notificação de teste recebida
- [ ] deep link abre a tela correta
- [ ] preferências respeitadas
- [ ] dispositivo revogado não recebe

## Operação

- [ ] `/actuator/health` 200
- [ ] `/actuator/health/readiness` 200
- [ ] `/actuator/metrics` 404 sem token e 200 com token
- [ ] logs sem senha/token/service role
- [ ] App Links `verified`
- [ ] assinatura e `zipalign -P 16` validados

## Dispositivos

- [ ] AVD com Google Play Services
- [ ] aparelho físico (pendente de conexão ADB)
- [ ] Wi-Fi e dados móveis
