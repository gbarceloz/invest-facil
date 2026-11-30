package com.investfacil.api.common.web;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Constrói chaves opacas do rate limiter (SEC-001-07).
 *
 * IP/identificador nunca aparece em claro no store compartilhado: usa
 * HMAC-SHA256 com chave configurável (`app.rate-limit.hmac-key`); sem chave
 * configurada, cai para SHA-256 simples. Nenhum dado é logado.
 */
public final class RateLimitKeys {

    private RateLimitKeys() {
    }

    /** Chave por IP + bucket de rota: {@code rl:ip:<bucket>:<hmac(ip)>}. */
    public static String ipKey(String keyPrefix, String bucket, String ip, String hmacKey) {
        return keyPrefix + ":ip:" + bucket + ":" + hash(ip == null ? "" : ip, hmacKey);
    }

    /** HMAC-SHA256 se {@code secret} não vazio; senão SHA-256; hex minúsculo. */
    public static String hash(String value, String secret) {
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        byte[] digest;
        if (secret != null && !secret.isEmpty()) {
            try {
                Mac mac = Mac.getInstance("HmacSHA256");
                mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
                digest = mac.doFinal(bytes);
            } catch (Exception ex) {
                digest = sha256(bytes);
            }
        } else {
            digest = sha256(bytes);
        }
        return toHex(digest);
    }

    private static byte[] sha256(byte[] bytes) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(bytes);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 indisponível", ex);
        }
    }

    private static String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return sb.toString();
    }
}
