package com.investfacil.api.simulator;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FixedIncomeServiceTest {

    private final FixedIncomeService service = new FixedIncomeService();

    @Test
    void cdiHundredPercentUsesEffectiveAnnualRate() {
        var result = service.calculate(new FixedIncomeDtos.FixedIncomeRequest(
                FixedIncomeDtos.Product.CDI, new BigDecimal("1000.00"),
                BigDecimal.ZERO, 12, new BigDecimal("12.000"),
                new BigDecimal("100"), new BigDecimal("4.000"), BigDecimal.ZERO));
        assertEquals(new BigDecimal("1120.00"), result.grossAmount());
        assertEquals(new BigDecimal("120.00"), result.grossYield());
        assertEquals(0, result.taxAmount().signum());
        assertEquals(12, result.series().size() - 1);
    }

    @Test
    void cdiPercentIsNotLinear() {
        var result = service.calculate(new FixedIncomeDtos.FixedIncomeRequest(
                FixedIncomeDtos.Product.CDI, new BigDecimal("1000.00"),
                BigDecimal.ZERO, 12, new BigDecimal("12.000"),
                new BigDecimal("50"), BigDecimal.ZERO, BigDecimal.ZERO));
        assertTrue(result.grossAmount().compareTo(new BigDecimal("1060.00")) < 0);
        assertTrue(result.grossAmount().compareTo(new BigDecimal("1050.00")) > 0);
    }

    @Test
    void cdbAppliesRegressiveTaxAndCosts() {
        var result = service.calculate(new FixedIncomeDtos.FixedIncomeRequest(
                FixedIncomeDtos.Product.CDB, new BigDecimal("1000.00"),
                BigDecimal.ZERO, 12, new BigDecimal("12.000"),
                BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("10.00")));
        assertEquals(new BigDecimal("20.0"), result.taxRatePercent());
        assertEquals(new BigDecimal("24.00"), result.taxAmount());
        assertEquals(new BigDecimal("1086.00"), result.netAmount());
    }

    @Test
    void monthlyContributionsIncreaseInvestedAndBalance() {
        var result = service.calculate(new FixedIncomeDtos.FixedIncomeRequest(
                FixedIncomeDtos.Product.SAVINGS, new BigDecimal("100.00"),
                new BigDecimal("100.00"), 3, new BigDecimal("6.000"),
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO));
        assertEquals(new BigDecimal("400.00"), result.investedAmount());
        assertTrue(result.grossAmount().compareTo(result.investedAmount()) > 0);
        assertEquals(result.grossAmount(), result.series().get(result.series().size() - 1).grossBalance());
    }
}
