package com.investfacil.api.notifications;

/**
 * Transporte de push. Implementações reais só são ativadas quando as
 * credenciais do provedor estão presentes no ambiente.
 */
public interface PushSender {

    String provider();

    boolean isConfigured();

    void send(PushDevice device, PushDelivery delivery);
}
