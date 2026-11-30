package com.investfacil.api.fina;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaResponseValidatorTest {

    private final FinaResponseValidator validator = new FinaResponseValidator();

    @Test
    void allowsIllustrativeRoundNumbersAndCommonPercentages() {
        var verdict = validator.validate(
                "Imagine que você empresta R$ 100. Se o produto paga 100% do CDI, "
                        + "você recebe a régua inteira; 80% paga um pouco menos.",
                "CDI é uma taxa de referência da renda fixa.");
        assertTrue(verdict.valid(), verdict.reason());
    }

    @Test
    void rejectsGuaranteedReturnsAndPredictions() {
        assertFalse(validator.validate("Esse investimento tem retorno garantido.",
                "").valid());
        assertFalse(validator.validate("A ação vai subir com certeza.",
                "").valid());
        assertFalse(validator.validate("Recomendo comprar agora.", "").valid());
    }

    @Test
    void rejectsPreciseMoneyThatIsNotInTheGrounding() {
        assertFalse(validator.validate("O rendimento foi de R$ 1.234,56.",
                "O usuário ainda não registrou aportes.").valid());
    }

    @Test
    void acceptsPreciseMoneyPresentInTheGrounding() {
        assertTrue(validator.validate("O rendimento foi de R$ 1.234,56.",
                "Total aportado: R$ 1.234,56.").valid());
    }

    @Test
    void rejectsSpecificPercentageNotInTheGrounding() {
        assertFalse(validator.validate("A Selic está em 14%.", "Selic meta: 13,75%.")
                .valid());
    }

    @Test
    void acceptsSpecificPercentagePresentInTheGrounding() {
        assertTrue(validator.validate("A Selic está em 13,75%.",
                "Selic meta: 13,75% ao ano.").valid());
    }
}
