package com.investfacil.api.simulator;

import com.investfacil.api.common.error.BusinessException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FixedIncomeServiceTest {

    private final FixedIncomeService service = new FixedIncomeService();

    private FixedIncomeDtos.FixedIncomeRequest request(
            FixedIncomeDtos.Product product, String initial, String monthly,
            int months, String annual, String percentOfRate, String inflation,
            String costs, LocalDate start, LocalDate end, String tr) {
        return new FixedIncomeDtos.FixedIncomeRequest(product,
                new BigDecimal(initial), new BigDecimal(monthly), months,
                new BigDecimal(annual), new BigDecimal(percentOfRate),
                new BigDecimal(inflation), new BigDecimal(costs), start, end,
                tr == null ? null : new BigDecimal(tr));
    }

    @Test
    void cdiHundredPercentUsesEffectiveAnnualRate() {
        var result = service.calculate(request(FixedIncomeDtos.Product.CDI,
                "1000.00", "0", 12, "12.000", "100", "4.000", "0",
                null, null, null));
        assertEquals(new BigDecimal("1120.00"), result.grossAmount());
        assertEquals(new BigDecimal("120.00"), result.grossYield());
        assertEquals(0, result.taxAmount().signum());
        assertEquals(12, result.series().size() - 1);
        assertEquals(365, result.termDays());
        assertTrue(result.dayCountConvention().contains("30,4375"));
    }

    @Test
    void cdiPercentIsNotLinear() {
        var result = service.calculate(request(FixedIncomeDtos.Product.CDI,
                "1000.00", "0", 12, "12.000", "50", "0", "0",
                null, null, null));
        assertTrue(result.grossAmount().compareTo(new BigDecimal("1060.00")) < 0);
        assertTrue(result.grossAmount().compareTo(new BigDecimal("1050.00")) > 0);
    }

    @Test
    void cdbAppliesRegressiveTaxAndCosts() {
        var result = service.calculate(request(FixedIncomeDtos.Product.CDB,
                "1000.00", "0", 12, "12.000", "0", "0", "10.00",
                null, null, null));
        assertEquals(new BigDecimal("17.50"), result.taxRatePercent());
        assertEquals(new BigDecimal("21.00"), result.taxAmount());
        assertEquals(new BigDecimal("1089.00"), result.netAmount());
        assertEquals(result.netAmount(),
                result.series().get(result.series().size() - 1).netBalance());
    }

    @Test
    void irBracketsRespectDayBoundaries() {
        LocalDate start = LocalDate.of(2026, 1, 1);
        assertBracket(start, 180, "22.50");
        assertBracket(start, 181, "20.00");
        assertBracket(start, 360, "20.00");
        assertBracket(start, 361, "17.50");
        assertBracket(start, 720, "17.50");
        assertBracket(start, 721, "15.00");
    }

    private void assertBracket(LocalDate start, int days, String expectedRate) {
        var result = service.calculate(request(FixedIncomeDtos.Product.CDB,
                "10000.00", "0", 1, "10.000", "0", "0", "0",
                start, start.plusDays(days), null));
        assertEquals(days, result.termDays());
        assertEquals(0, result.iofAmount().signum(), "sem IOF após 30 dias");
        assertEquals(0, new BigDecimal(expectedRate)
                .compareTo(result.effectiveTaxRatePercent()),
                "faixa esperada " + expectedRate + " em " + days + " dias");
    }

    @Test
    void iofAppliesToEarlyRedemptionOnYieldOnly() {
        LocalDate start = LocalDate.of(2026, 1, 1);
        var result = service.calculate(request(FixedIncomeDtos.Product.CDB,
                "1000.00", "0", 1, "12.000", "0", "0", "0",
                start, start.plusDays(10), null));
        assertTrue(result.iofAmount().signum() > 0);
        assertTrue(result.taxAmount().signum() > 0);
        assertTrue(result.netAmount().compareTo(new BigDecimal("1000.00")) > 0);
        assertTrue(result.netAmount().compareTo(result.grossAmount()) < 0);
        assertTrue(result.effectiveTaxRatePercent()
                .compareTo(new BigDecimal("22.50")) > 0);
        assertTrue(result.taxBrackets().stream()
                .anyMatch(bracket -> bracket.label().startsWith("IOF")));
    }

    @Test
    void savingsUsesOwnRuleInsteadOfSelicDirectly() {
        var high = service.calculate(request(FixedIncomeDtos.Product.SAVINGS,
                "1000.00", "0", 12, "10.000", "0", "0", "0",
                null, null, "0"));
        assertTrue(high.effectiveAnnualRate().compareTo(new BigDecimal("6.16")) > 0);
        assertTrue(high.effectiveAnnualRate().compareTo(new BigDecimal("6.18")) < 0);
        assertEquals(0, high.taxAmount().signum());
        assertEquals(0, high.iofAmount().signum());

        var low = service.calculate(request(FixedIncomeDtos.Product.SAVINGS,
                "1000.00", "0", 12, "7.000", "0", "0", "0",
                null, null, "0"));
        assertEquals(new BigDecimal("4.900"), low.effectiveAnnualRate());
        assertEquals(new BigDecimal("1049.00"), low.grossAmount());
    }

    @Test
    void monthlyContributionsUseEachContributionHoldingPeriod() {
        var result = service.calculate(request(FixedIncomeDtos.Product.CDB,
                "1000.00", "100.00", 12, "12.000", "0", "0", "0",
                null, null, null));
        assertEquals(new BigDecimal("2200.00"), result.investedAmount());
        assertTrue(result.grossAmount().compareTo(result.investedAmount()) > 0);
        assertTrue(result.taxBrackets().size() >= 2,
                "aportes recentes entram na faixa de 22,5%");
        assertEquals(result.grossAmount(),
                result.series().get(result.series().size() - 1).grossBalance());
    }

    @Test
    void negativeYieldProducesNoTax() {
        var result = service.calculate(request(FixedIncomeDtos.Product.TREASURY_SELIC,
                "1000.00", "0", 12, "-10.000", "0", "0", "5.00",
                null, null, null));
        assertTrue(result.grossAmount().compareTo(result.investedAmount()) < 0);
        assertEquals(0, result.taxAmount().signum());
        assertEquals(0, result.iofAmount().signum());
        assertEquals(result.grossAmount().subtract(new BigDecimal("5.00")),
                result.netAmount());
    }

    @Test
    void invalidDatesAreRejected() {
        LocalDate start = LocalDate.of(2026, 1, 10);
        assertThrows(BusinessException.class, () -> service.calculate(
                request(FixedIncomeDtos.Product.CDB, "1000.00", "0", 1,
                        "10.000", "0", "0", "0", start, start, null)));
        assertThrows(BusinessException.class, () -> service.calculate(
                request(FixedIncomeDtos.Product.CDB, "1000.00", "0", 1,
                        "10.000", "0", "0", "0", start, null, null)));
    }

    @Test
    void resultsUseMonetaryScale() {
        var result = service.calculate(request(FixedIncomeDtos.Product.CDB,
                "1000.00", "0", 7, "12.345", "0", "0", "0",
                null, null, null));
        assertEquals(2, result.grossAmount().scale());
        assertEquals(2, result.netAmount().scale());
        assertEquals(2, result.taxAmount().scale());
        assertEquals(2, result.iofAmount().scale());
    }
}
