# Play Store — checklist de lançamento (M07)

**Não publicar automaticamente.** Este pacote precisa de aprovação do proprietário.

## Identidade

- Application ID: `br.com.investfacil.app`
- Versão: `0.5.0` / versionCode `5`
- AAB: `mobile/artifacts/investfacil-m07-release.aab`
- Assinatura: upload key `CN=Invest Facil`
- Fingerprint SHA-256:
  `80:F0:AE:C5:02:20:9B:14:EC:A7:81:82:47:FA:7C:67:08:5F:E1:6C:EA:E5:8C:F9:80:5F:F1:D9:6A:AB:FA:55`

## Obrigatório antes do envio

- [ ] Conta de desenvolvedor Google Play ativa e aceita os termos.
- [ ] AAB 0.5.0 revisado e assinado.
- [ ] App Links verificados no domínio de produção.
- [ ] URL de privacidade pública: `https://invest-facil-beige.vercel.app/privacidade`
- [ ] Termos públicos: `https://invest-facil-beige.vercel.app/termos`
- [ ] Exclusão de conta no app: Perfil → Excluir minha conta.
- [ ] Instrução de exclusão fora do app na política de privacidade (e-mail de contato).
- [ ] Data Safety preenchido: conta, e-mail, dados financeiros voluntários, histórico de aprendizagem, identificadores de dispositivo, diagnósticos; criptografia em trânsito; exclusão disponível.
- [ ] Classificação etária (questionário Play) respondida.
- [ ] Ícone 512×512, feature graphic 1024×500 e capturas de telefone.
- [ ] Descrição curta (80), descrição completa, categoria Educação.
- [ ] Permissões revisadas: internet, notificações; sem câmera/storage/overlay.
- [ ] Teste interno com AAB, pelo menos um dispositivo Android.
- [ ] Política de privacidade e termos revisados juridicamente.
- [ ] Confirmar que não há recomendação de investimento nem execução de ordens.

## Push

- [ ] Firebase/EAS autenticados.
- [ ] `google-services.json` no build (não versionar segredo desnecessário).
- [ ] `EAS_PROJECT_ID`/`projectId` configurado.
- [ ] `FCM_PROJECT_ID` e `FCM_SERVICE_ACCOUNT_JSON` no Render.
- [ ] Permissão solicitada contextualmente em Perfil → Notificações.
- [ ] Notificação real recebida e rota aberta ao tocar.

## Vídeo

- [ ] Bucket privado separado configurado.
- [ ] Vídeos reais registrados em `video_assets`.
- [ ] URL assinada, expiração e renovação validadas no player.
- [ ] Fluxo vídeo → fichas → quiz → conclusão validado no aparelho.

## Bloqueios atuais

- Celular físico não reconhecido pelo ADB.
- Firebase/EAS sem autenticação.
- Supabase Storage privado sem service role/configuração.
- AAB gerado, mas ainda não testado no celular físico.
