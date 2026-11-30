package com.investfacil.api.auth;

import com.investfacil.api.config.AppProperties;
import com.investfacil.api.users.User;
import jakarta.annotation.PostConstruct;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Envio de e-mail transacional (SEC-001-19).
 *
 * <p>Envia via API Resend quando {@code MAIL_ENABLED=true} e há chave; senão
 * não faz nada (nada de e-mail quando {@code MAIL_ENABLED=false}, e o produtor
 * nem enfileira na outbox). O provedor é chamado FORA de qualquer transação
 * de banco. Timeouts explícitos: connect (default 2s) e read (default 5s),
 * configuráveis em {@code app.mail.connect-timeout-ms}/{@code read-timeout-ms}.
 *
 * <p>PRIVACIDADE: NUNCA registra em log token cru, link com token, e-mail,
 * nome ou qualquer PII; NÃO propaga mensagem crua do provedor. Falha do
 * provedor é sinalizada com {@link EmailDeliveryException} sanitizada para o
 * worker aplicar retry limitado; NÃO derruba cadastro/reset.</p>
 */
@Service
public class EmailService {

    private static final String RESEND_URL = "https://api.resend.com/emails";

    private final AppProperties properties;
    private RestClient restClient;

    public EmailService(AppProperties properties) {
        this.properties = properties;
    }

    @PostConstruct
    void init() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(Math.max(1, properties.getMail().getConnectTimeoutMs())));
        factory.setReadTimeout(Duration.ofMillis(Math.max(1, properties.getMail().getReadTimeoutMs())));
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    // ------------------------------------------------------------------
    // API mantida (compatibilidade)
    // ------------------------------------------------------------------

    public void sendVerification(User user, String rawToken) {
        sendVerification(user.getEmail(), user.getName(), rawToken);
    }

    public void sendPasswordReset(User user, String rawToken) {
        sendPasswordReset(user.getEmail(), user.getName(), rawToken);
    }

    // ------------------------------------------------------------------
    // Envio usado pelo worker da outbox
    // ------------------------------------------------------------------

    public void sendVerification(String toEmail, String recipientName, String rawToken) {
        send(new PreparedEmail(null, toEmail, recipientName, EmailTokenType.EMAIL_VERIFY, rawToken));
    }

    public void sendPasswordReset(String toEmail, String recipientName, String rawToken) {
        send(new PreparedEmail(null, toEmail, recipientName, EmailTokenType.PASSWORD_RESET, rawToken));
    }

    /** Envia um {@link PreparedEmail} já montado. Nunca loga token/PII. */
    public void send(PreparedEmail prepared) {
        if (!properties.getMail().isEnabled()) {
            // MAIL_ENABLED=false: nada é enviado nem enfileirado; nada é logado.
            return;
        }
        String apiKey = properties.getMail().getResendApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            // Provedor não configurado: tratar como falha transitória p/ retry,
            // sem revelar token/PII. Não derruba o fluxo de negócio.
            throw new EmailDeliveryException("provider-not-configured");
        }

        String base = properties.getAuth().getFrontendBaseUrl();
        boolean reset = prepared.type() == EmailTokenType.PASSWORD_RESET;
        String link = base + (reset ? "/redefinir-senha?token=" : "/verificar-email?token=")
                + prepared.rawToken();
        String subject;
        String html;
        if (reset) {
            subject = "Redefinição de senha — Invest Fácil";
            html = "<h2>Redefinir senha</h2>"
                    + "<p>Olá, " + escape(prepared.recipientName()) + ". Recebemos um pedido de redefinição de senha.</p>"
                    + "<p><a href=\"" + escape(link) + "\">Criar nova senha</a></p>"
                    + "<p>O link expira em 1 hora. Se não foi você, ignore esta mensagem.</p>";
        } else {
            subject = "Confirme seu e-mail — Invest Fácil";
            html = "<h2>Bem-vindo ao Invest Fácil</h2>"
                    + "<p>Olá, " + escape(prepared.recipientName()) + ". Confirme seu e-mail para ativar sua conta.</p>"
                    + "<p><a href=\"" + escape(link) + "\">Confirmar e-mail</a></p>"
                    + "<p>O link expira em 24 horas. Se você não criou a conta, ignore esta mensagem.</p>";
        }

        try {
            restClient.post()
                    .uri(RESEND_URL)
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "from", properties.getMail().getFrom(),
                            "to", List.of(prepared.toEmail()),
                            "subject", subject,
                            "html", html))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RuntimeException ex) {
            // Sanitiza: sem mensagem crua do provedor, sem token/PII.
            // Nunca relança erro que contenha destinatário/link.
            throw new EmailDeliveryException("provider-error:" + ex.getClass().getSimpleName());
        }
    }

    private static String escape(String value) {
        return value == null ? "" : value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
