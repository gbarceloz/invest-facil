package com.investfacil.api.fina;

import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Decide se a mensagem depende de dados privados do usuário. Nessa situação, a
 * Fina não envia o contexto para o provedor público sem chave: usa o fallback
 * determinístico, que tem os números exatos.
 */
@Component
public class FinaTopicGuard {

    public boolean isPersonal(String message) {
        String text = normalize(message);
        boolean firstPerson = containsAny(text, "meu", "minha", "meus", "minhas",
                "comigo", "para mim", " eu ");
        boolean data = containsAny(text, "aporte", "contribu", "meta", "objetivo",
                "carteira", "posicao", "simulacao", "paper", "aula", "trilha",
                "desempenho", "progresso", "evolucao", "jornada", "perfil",
                "insight", "notificacao", "saldo", "operacao", "compra", "venda",
                "reserva", "divida", "orcamento", "gasto", "cartao", "saude",
                "score", "xp", "sequencia");
        boolean direct = containsAny(text, "como estou", "quanto falta",
                "quanto preciso", "meu desempenho", "minha evolucao",
                "meus aportes", "minha carteira", "minhas metas");
        return (firstPerson && data) || direct;
    }

    public boolean isResearchable(String message) {
        String text = normalize(message);
        return containsAny(text, "o que e", "o que sao", "como funciona",
                "me explica", "significa", "quem foi", "qual a", "qual o",
                "atual", "hoje", "selic", "cdi", "ipca", "inflacao", "dolar",
                "open finance", "blockchain", "fundo", "tesouro", "renda fixa",
                "cripto", "bitcoin", "economia", "juros");
    }

    private static boolean containsAny(String text, String... terms) {
        for (String term : terms) {
            if (text.contains(term)) return true;
        }
        return false;
    }

    private static String normalize(String value) {
        String lower = value == null ? "" : value.toLowerCase(Locale.ROOT);
        return Normalizer.normalize(lower, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replaceAll("[^a-z0-9\\s,]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
