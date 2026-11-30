package com.investfacil.api.fina;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Detecta o estilo pedido pela pessoa e o nível de explicação adequado ao
 * perfil. O mesmo estilo é usado no prompt da LLM e nas respostas
 * determinísticas, para a experiência ser consistente mesmo sem chave.
 */
public final class FinaStyle {

    public enum Level {
        CHILD,
        SIMPLE,
        DEFAULT,
        DETAILED,
        TECHNICAL
    }

    public record Style(Level level, boolean summary, boolean casual, boolean emojis) {
    }

    private FinaStyle() {
    }

    public static Style detect(String message, FinaContext context) {
        String text = normalize(message);
        boolean child = containsAny(text, "crianca", "5 anos", "cinco anos", "dez anos",
                "como se eu fosse", "para um leigo", "sem termos tecnicos",
                "explique devagar", "bem simples", "bem devagar");
        boolean summary = containsAny(text, "resumido", "resuma", "poucas palavras",
                "curto", "direto", "em 2 frases", "em duas frases", "bem rapido",
                "resumida", "resumir");
        boolean detailed = containsAny(text, "detalhado", "a fundo", "completo",
                "profundidade", "mais exemplos", "passo a passo", "com exemplo",
                "explique melhor");
        boolean technical = containsAny(text, "tecnico", "avancado", "termos tecnicos",
                "aprofunde", "mais tecnico");
        boolean casual = containsAny(text, "kkk", "haha", "vlw", "valeu", "tamo junto",
                "daora", "mano", "cara", "tu e", "curti", "gostei");
        boolean emojis = containsAny(text, "emoji", "divertido", "engracado") || casual;

        Level level;
        if (child) {
            level = Level.CHILD;
        } else if (technical) {
            level = Level.TECHNICAL;
        } else if (detailed) {
            level = Level.DETAILED;
        } else if (context != null && context.profile() != null) {
            String knowledge = context.profile().knowledgeLevel();
            level = switch (knowledge == null ? "" : knowledge) {
                case "ZERO" -> Level.SIMPLE;
                case "ADVANCED" -> Level.TECHNICAL;
                default -> Level.DEFAULT;
            };
        } else {
            level = Level.DEFAULT;
        }
        return new Style(level, summary, casual, emojis);
    }

    public static String instruction(Style style) {
        if (style == null) return "";
        StringBuilder text = new StringBuilder("ESTILO PEDIDO: ");
        text.append(switch (style.level()) {
            case CHILD -> "explique como se a pessoa tivesse 10 anos: frases curtas, "
                    + "analogias do dia a dia, um exemplo concreto e nenhum jargão.";
            case SIMPLE -> "use linguagem simples, frases curtas e um exemplo concreto; "
                    + "evite jargão.";
            case DEFAULT -> "use linguagem natural e didática, sem jargão desnecessário.";
            case DETAILED -> "explique com calma, com dois exemplos e um passo a passo curto.";
            case TECHNICAL -> "pode usar termos técnicos, mas explique cada um em seguida.";
        });
        if (style.summary()) {
            text.append(" Responda de forma resumida, em no máximo quatro frases ou dois "
                    + "parágrafos curtos.");
        }
        if (style.casual()) {
            text.append(" Use um tom descontraído, como um amigo, com gírias leves se "
                    + "couber.");
        }
        if (style.emojis()) {
            text.append(" Use no máximo dois emojis.");
        }
        return text.toString();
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
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
