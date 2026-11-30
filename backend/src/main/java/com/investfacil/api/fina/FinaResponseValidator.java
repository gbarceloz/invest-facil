package com.investfacil.api.fina;

import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Barreira determinística contra alucinação em respostas geradas por LLM.
 *
 * <p>Ela não tenta provar que o texto é verdadeiro; ela bloqueia os erros mais
 * perigosos para um app financeiro:</p>
 * <ul>
 *   <li>promessa de retorno, previsão de mercado ou recomendação individual;</li>
 *   <li>valores monetários com centavos e percentuais precisos que não aparecem
 *       no contexto/fonte fornecida;</li>
 *   <li>respostas vazias ou curtas demais.</li>
 * </ul>
 *
 * <p>Se a resposta for reprovada, o chat usa o fallback determinístico, que só
 * repete números do contexto real.</p>
 */
@Component
public class FinaResponseValidator {

    public record Verdict(boolean valid, String reason) {
        public static Verdict ok() {
            return new Verdict(true, "ok");
        }

        public static Verdict reject(String reason) {
            return new Verdict(false, reason);
        }
    }

    private static final Pattern MONEY_CENTS = Pattern.compile(
            "R\\$\\s*\\d{1,3}(?:\\.\\d{3})*,\\d{2}|R\\$\\s*\\d+,\\d{2}");
    private static final Pattern PLAIN_DECIMAL = Pattern.compile(
            "\\b\\d{1,3}(?:\\.\\d{3})*,\\d{2}\\b|\\b\\d+\\.\\d{2}\\b");
    private static final Pattern PERCENT_DECIMAL = Pattern.compile(
            "\\d+(?:[.,]\\d+)?\\s*%");
    private static final Pattern INTEGER_PERCENT = Pattern.compile("(\\d{1,3})\\s*%");

    private static final Set<Integer> ILLUSTRATIVE_PERCENTAGES = Set.of(
            0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 150, 200);

    private static final Set<String> BANNED_CLAIMS = Set.of(
            "retorno garantido", "lucro garantido", "rentabilidade garantida",
            "é garantido", "garantia de retorno", "garantia de lucro",
            "sem risco", "certeza de lucro", "certeza de retorno",
            "vai subir", "vai cair", "vai valorizar", "vai disparar",
            "recomendo comprar", "recomendo vender", "eu compraria",
            "compre agora", "venda tudo", "pode comprar sem medo");

    public Verdict validate(String response, String grounding) {
        if (response == null || response.isBlank() || response.strip().length() < 8) {
            return Verdict.reject("empty");
        }
        String normalized = response.toLowerCase(Locale.ROOT)
                .replace("não é garantido", "")
                .replace("nao e garantido", "")
                .replace("não há garantia", "")
                .replace("nao ha garantia", "")
                .replace("não garante", "")
                .replace("nao garante", "")
                .replace("sem garantia", "");
        for (String claim : BANNED_CLAIMS) {
            if (normalized.contains(claim)) {
                return Verdict.reject("promise:" + claim);
            }
        }

        Set<String> allowed = new HashSet<>(preciseNumbers(grounding));
        for (Integer percent : integerPercentages(grounding)) {
            allowed.add(percent + "%");
        }
        for (String number : preciseNumbers(response)) {
            if (!allowed.contains(number)) {
                // Valores redondos com centavos zerados são exemplos didáticos
                // comuns ("R$ 100,00"); não são uma precisão inventada.
                if (number.endsWith(".00")) continue;
                return Verdict.reject("unsupported-number:" + number);
            }
        }
        for (Integer percent : integerPercentages(response)) {
            if (!allowed.contains(percent + "%")
                    && !ILLUSTRATIVE_PERCENTAGES.contains(percent)) {
                return Verdict.reject("unsupported-percent:" + percent);
            }
        }
        return Verdict.ok();
    }

    private static Set<String> preciseNumbers(String text) {
        Set<String> numbers = new HashSet<>();
        if (text == null) return numbers;
        Matcher money = MONEY_CENTS.matcher(text);
        while (money.find()) {
            numbers.add(normalizeMoney(money.group()));
        }
        Matcher plain = PLAIN_DECIMAL.matcher(text);
        while (plain.find()) {
            numbers.add(normalizeMoney(plain.group()));
        }
        Matcher percent = PERCENT_DECIMAL.matcher(text);
        while (percent.find()) {
            String value = percent.group().replace("%", "").trim().replace(',', '.');
            // Só entra no conjunto preciso quando tem casas decimais.
            if (value.matches("\\d+\\.\\d+")) {
                numbers.add(value + "%");
            }
        }
        return numbers;
    }

    private static Set<Integer> integerPercentages(String text) {
        Set<Integer> values = new HashSet<>();
        if (text == null) return values;
        Matcher matcher = INTEGER_PERCENT.matcher(text);
        while (matcher.find()) {
            values.add(Integer.parseInt(matcher.group(1)));
        }
        return values;
    }

    private static String normalizeMoney(String raw) {
        String digits = raw.replace("R$", "").replace(" ", "").trim();
        if (digits.contains(",")) {
            digits = digits.replace(".", "").replace(',', '.');
        }
        return digits;
    }
}
