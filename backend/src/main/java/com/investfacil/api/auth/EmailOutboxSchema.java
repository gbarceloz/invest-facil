package com.investfacil.api.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * SEC-001-19 / V20 - detecta se a tabela email_outbox j? existe.
 *
 * <p>Permite que o c?digo novo inicie com o schema V19 (sem a tabela) e ative
 * a outbox somente depois que a migration V20 for aplicada. N?o lan?a: em caso
 * de erro de cat?logo, a outbox ? considerada indispon?vel.</p>
 */
@Component
public class EmailOutboxSchema {

    private final JdbcTemplate jdbc;

    public EmailOutboxSchema(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean isAvailable() {
        try {
            Boolean exists = jdbc.queryForObject(
                    "select to_regclass('investfacil.email_outbox') is not null",
                    Boolean.class);
            return Boolean.TRUE.equals(exists);
        } catch (RuntimeException ex) {
            return false;
        }
    }
}
