package com.investfacil.api.auth;

/**
 * Falha ao entregar e-mail transacional ao provedor (SEC-001-19).
 *
 * <p>A mensagem é sanitizada: NUNCA contém token, link com token, PII ou
 * credencial. O worker aplica retry limitado com backoff; nunca propaga para o
 * fluxo de cadastro/reset.</p>
 */
public class EmailDeliveryException extends RuntimeException {

    public EmailDeliveryException(String message) {
        super(message);
    }

    public EmailDeliveryException(String message, Throwable cause) {
        super(message, cause);
    }
}
