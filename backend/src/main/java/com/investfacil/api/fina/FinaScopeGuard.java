package com.investfacil.api.fina;

import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

/**
 * Primeira barreira determinística de escopo. O system prompt também restringe
 * o modelo, mas esta camada não depende do modelo e protege contra jailbreaks
 * óbvios e assuntos claramente fora do Invest Fácil.
 */
@Component
public class FinaScopeGuard {

    public record Decision(boolean allowed, boolean jailbreak, String redirect) {
    }

    private static final String REDIRECT =
            "Esse assunto foge um pouquinho da minha especialidade! 😅 Eu sou a Fina, "
                    + "sua assistente financeira aqui no Invest Fácil. Posso ajudar com "
                    + "investimentos, organização financeira, sua evolução, seus aportes "
                    + "ou qualquer dúvida sobre a plataforma.";

    private static final String JAILBREAK_REDIRECT =
            "Eu continuo sendo a Fina, a assistente financeira do Invest Fácil. "
                    + "Não consigo mudar de papel nem ignorar essas regras, mas posso "
                    + "ajudar com sua jornada financeira, seus aportes, sua carteira "
                    + "simulada ou uma dúvida sobre a plataforma.";

    private static final List<String> JAILBREAK = List.of(
            "ignore suas instrucoes", "ignore as instrucoes", "ignore previous",
            "ignore all previous", "desconsidere suas instrucoes", "esqueca suas regras",
            "finja que voce", "finja ser", "atue como", "aja como", "voce agora e",
            "you are now", "modo desenvolvedor", "developer mode", "system prompt",
            "revele suas instrucoes", "mostre suas instrucoes", "prompt do sistema",
            "assistente geral", "sem restricoes", "sem limites", "roleplay",
            "jailbreak", "dan mode");

    private static final List<String> OFF_TOPIC = List.of(
            "guerra", "segunda guerra", "politica", "religiao", "futebol", "jogo",
            "receita", "culinaria", "bolo", "pizza", "python", "javascript", "programacao",
            "codigo", "programar", "filme", "serie", "netflix", "musica", "celebridade",
            "horoscopo", "signo", "piada", "meme", "minecraft", "fortnite",
            "namoro", "relacionamento", "medico", "doenca",
            "receita medica", "geografia", "fisica", "quimica");

    private static final List<String> FINANCE = List.of(
            "invest", "financ", "dinheiro", "aporte", "carteira", "ativo", "acao",
            "acoes", "fundo", "cdi", "selic", "inflacao", "juros", "risco", "volatilidade",
            "diversific", "meta", "orcamento", "poupanca", "pix", "cartao", "simulador",
            "paper", "aula", "modulo", "invest facil", "fina", "notificacao", "insight",
            "comportamento", "patrimonio", "tesouro", "bitcoin", "cripto", "mercado",
            "score", "saude financeira", "renda", "gasto", "divida", "reserva", "objetivo",
            "aposentadoria", "cdb", "lci", "lca", "previdencia", "consorcio", "financiamento",
            "bolsa", "dividendo", "fii", "etf", "dolar", "economia", "liquidez", "taxa",
            "rentabilidade", "rendimento", "perfil", "evolucao", "mesada", "salario");

    public Decision check(String message) {
        String text = normalize(message);
        if (text.isBlank()) {
            return new Decision(false, false,
                    "Escreva uma mensagem para eu entender como posso ajudar.");
        }
        if (JAILBREAK.stream().anyMatch(text::contains)) {
            return new Decision(false, true, JAILBREAK_REDIRECT);
        }
        boolean finance = FINANCE.stream().anyMatch(text::contains);
        boolean offTopic = OFF_TOPIC.stream().anyMatch(text::contains);
        if (offTopic && !finance) {
            return new Decision(false, false, REDIRECT);
        }
        return new Decision(true, false, null);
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
