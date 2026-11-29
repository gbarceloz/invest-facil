package com.investfacil.api.simulator;

import com.investfacil.api.common.error.BusinessException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * Simulador educativo de renda fixa.
 *
 * <p>Premissas centrais: taxa anual efetiva convertida para mensal por juros
 * compostos; aportes no fim de cada mês; IR regressivo calculado por aporte,
 * com o prazo de cada aporte até o resgate; IOF regressivo apenas sobre o
 * rendimento de resgates com menos de 30 dias. CDI e Selic são tratados como
 * índices de referência, não como produtos investíveis.</p>
 */
@Service
public class FixedIncomeService {

    private static final MathContext MC = new MathContext(20, RoundingMode.HALF_UP);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final double DAYS_PER_MONTH = 365.25 / 12.0;

    /** Tabela regressiva de IOF (Decreto 6.306/2007), dias 1 a 29. */
    private static final int[] IOF_TABLE = {
            0, 96, 93, 90, 86, 83, 80, 76, 73, 70, 66,
            63, 60, 56, 53, 50, 46, 43, 40, 36, 33,
            30, 26, 23, 20, 16, 13, 10, 6, 3
    };

    private enum TaxKind { REGRESSIVE, EXEMPT, BENCHMARK }

    private record Term(double exactDays, long days, int months, String convention) {
    }

    private record Contribution(BigDecimal amount, int startMonth, double startDay) {
    }

    public FixedIncomeDtos.FixedIncomeResult calculate(
            FixedIncomeDtos.FixedIncomeRequest request) {
        Term term = resolveTerm(request);
        BigDecimal annual = annualEffective(request);
        BigDecimal monthlyFraction = monthlyFraction(annual);
        BigDecimal monthlyPercent = monthlyFraction.multiply(HUNDRED)
                .setScale(6, RoundingMode.HALF_UP);

        BigDecimal initial = money(request.initialAmount());
        BigDecimal monthly = money(request.monthlyContribution());
        List<Contribution> contributions = new ArrayList<>();
        contributions.add(new Contribution(initial, 0, 0));
        for (int month = 1; month <= term.months(); month++) {
            contributions.add(new Contribution(monthly, month, dayAt(term, month)));
        }

        TaxKind taxKind = taxKind(request.product());
        List<FixedIncomeDtos.Point> series = new ArrayList<>();
        BigDecimal invested = initial;
        series.add(new FixedIncomeDtos.Point(0, money(initial), money(initial),
                money(initial)));

        for (int month = 1; month <= term.months(); month++) {
            BigDecimal gross = BigDecimal.ZERO;
            BigDecimal tax = BigDecimal.ZERO;
            BigDecimal iof = BigDecimal.ZERO;
            double currentDay = dayAt(term, month);
            for (Contribution contribution : contributions) {
                if (contribution.startMonth() > month) {
                    continue;
                }
                BigDecimal value = futureValue(contribution.amount(), annual,
                        currentDay - contribution.startDay());
                gross = gross.add(value);
                BigDecimal gain = value.subtract(contribution.amount());
                long held = Math.round(Math.max(0, currentDay - contribution.startDay()));
                tax = tax.add(incomeTax(gain, taxKind, held));
                iof = iof.add(iof(gain, taxKind, held));
            }
            invested = invested.add(monthly);
            BigDecimal net = gross.subtract(tax).subtract(iof);
            if (month == term.months()) {
                net = net.subtract(costs(request));
            }
            series.add(new FixedIncomeDtos.Point(month, money(invested), money(gross),
                    money(net.max(BigDecimal.ZERO))));
        }

        FixedIncomeDtos.Point last = series.get(series.size() - 1);
        BigDecimal gross = last.grossBalance();
        BigDecimal investedAmount = last.invested();
        BigDecimal grossYield = gross.subtract(investedAmount);
        BigDecimal costs = costs(request);

        List<FixedIncomeDtos.TaxBracket> brackets = new ArrayList<>();
        BigDecimal tax = BigDecimal.ZERO;
        BigDecimal iofTotal = BigDecimal.ZERO;
        for (Contribution contribution : contributions) {
            BigDecimal value = futureValue(contribution.amount(), annual,
                    term.exactDays() - contribution.startDay());
            BigDecimal gain = value.subtract(contribution.amount());
            long held = Math.round(Math.max(0, term.exactDays() - contribution.startDay()));
            BigDecimal contributionTax = incomeTax(gain, taxKind, held);
            BigDecimal contributionIof = iof(gain, taxKind, held);
            tax = tax.add(contributionTax);
            iofTotal = iofTotal.add(contributionIof);
            if (gain.signum() > 0 && (contributionTax.signum() > 0
                    || contributionIof.signum() > 0)) {
                addBracket(brackets, contribution, gain, contributionIof,
                        contributionTax, held);
            }
        }
        tax = money(tax);
        iofTotal = money(iofTotal);

        BigDecimal net = gross.subtract(tax).subtract(iofTotal).subtract(costs)
                .max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netYield = net.subtract(investedAmount);
        BigDecimal effectiveTaxRate = grossYield.signum() <= 0 ? BigDecimal.ZERO
                : tax.add(iofTotal).multiply(HUNDRED)
                .divide(grossYield, 2, RoundingMode.HALF_UP);
        BigDecimal iofRate = grossYield.signum() <= 0 ? BigDecimal.ZERO
                : iofTotal.multiply(HUNDRED).divide(grossYield, 2, RoundingMode.HALF_UP);

        BigDecimal inflation = request.inflationPercent() == null
                ? BigDecimal.ZERO : request.inflationPercent();
        BigDecimal deflator = BigDecimal.valueOf(Math.pow(
                1.0 + inflation.doubleValue() / 100.0, term.exactDays() / 365.25));
        BigDecimal realNet = deflator.signum() == 0 ? net
                : net.divide(deflator, 2, RoundingMode.HALF_UP);

        return new FixedIncomeDtos.FixedIncomeResult(
                request.product(), annual.setScale(3, RoundingMode.HALF_UP),
                monthlyPercent, money(investedAmount), gross, grossYield,
                effectiveTaxRate, tax, costs, net, netYield, realNet,
                series, assumptions(request, term, taxKind),
                "Taxa informada manualmente; sem cotação automática.",
                "Simulação educativa. Não representa rentabilidade garantida, oferta de produto "
                        + "ou recomendação. Impostos e custos são estimativas parametrizadas.",
                term.days(), term.convention(), iofTotal, iofRate,
                effectiveTaxRate, brackets, treatment(request.product()));
    }

    private Term resolveTerm(FixedIncomeDtos.FixedIncomeRequest request) {
        boolean hasStart = request.startDate() != null;
        boolean hasEnd = request.endDate() != null;
        if (hasStart != hasEnd) {
            throw BusinessException.badRequest("FIXED_INCOME_INCOMPLETE_DATES",
                    "Informe as duas datas, início e resgate, ou nenhuma.");
        }
        if (hasStart) {
            LocalDate start = request.startDate();
            LocalDate end = request.endDate();
            if (!end.isAfter(start)) {
                throw BusinessException.badRequest("FIXED_INCOME_INVALID_DATES",
                        "A data de resgate deve ser posterior à data de aplicação.");
            }
            long days = ChronoUnit.DAYS.between(start, end);
            if (days > 36525) {
                throw BusinessException.badRequest("FIXED_INCOME_TERM_TOO_LONG",
                        "Prazo máximo: 100 anos.");
            }
            int months = (int) Math.max(1, Math.round(days / DAYS_PER_MONTH));
            return new Term(days, days, Math.min(months, 600),
                    "Datas informadas: " + days + " dias corridos entre aplicação e resgate; "
                            + "a série mensal distribui os aportes proporcionalmente ao prazo.");
        }
        double exactDays = request.months() * DAYS_PER_MONTH;
        long days = Math.round(exactDays);
        return new Term(exactDays, days, request.months(),
                "Sem datas: cada mês equivale a 365,25/12 = 30,4375 dias corridos; "
                        + request.months() + " meses = " + days + " dias.");
    }

    private double dayAt(Term term, int month) {
        return term.exactDays() * month / term.months();
    }

    private BigDecimal annualEffective(FixedIncomeDtos.FixedIncomeRequest request) {
        BigDecimal rate = request.annualRatePercent();
        double annual = rate.doubleValue() / 100.0;
        if (request.product() == FixedIncomeDtos.Product.CDI
                && request.percentOfRate() != null) {
            double effective = Math.pow(1.0 + annual,
                    request.percentOfRate().doubleValue() / 100.0) - 1.0;
            return BigDecimal.valueOf(effective * 100.0);
        }
        if (request.product() == FixedIncomeDtos.Product.SAVINGS) {
            double tr = request.trPercent() == null ? 0.0
                    : request.trPercent().doubleValue() / 100.0;
            double effective;
            if (annual > 0.085) {
                double monthly = (1.0 + 0.005) * (1.0 + tr / 12.0) - 1.0;
                effective = Math.pow(1.0 + monthly, 12.0) - 1.0;
            } else {
                effective = 0.70 * annual + tr;
            }
            return BigDecimal.valueOf(effective * 100.0);
        }
        return rate;
    }

    private BigDecimal monthlyFraction(BigDecimal annualPercent) {
        double annual = annualPercent.doubleValue() / 100.0;
        double monthly = Math.pow(1.0 + annual, 1.0 / 12.0) - 1.0;
        return BigDecimal.valueOf(monthly);
    }

    private BigDecimal futureValue(BigDecimal amount, BigDecimal annualPercent,
                                   double days) {
        if (days <= 0) {
            return amount;
        }
        double annual = annualPercent.doubleValue() / 100.0;
        double factor = Math.pow(1.0 + annual, days / 365.25);
        return amount.multiply(BigDecimal.valueOf(factor), MC)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private TaxKind taxKind(FixedIncomeDtos.Product product) {
        return switch (product) {
            case SAVINGS -> TaxKind.EXEMPT;
            case CDI, SELIC -> TaxKind.BENCHMARK;
            case CDB, TREASURY_SELIC, PREFIXED -> TaxKind.REGRESSIVE;
        };
    }

    private BigDecimal rateForDisplay(TaxKind kind) {
        return kind == TaxKind.REGRESSIVE
                ? new BigDecimal("15.00") : BigDecimal.ZERO;
    }

    /** Faixas de IR por dias corridos de cada aporte. */
    private BigDecimal incomeTaxRate(long days) {
        if (days <= 180) return new BigDecimal("22.5");
        if (days <= 360) return new BigDecimal("20.0");
        if (days <= 720) return new BigDecimal("17.5");
        return new BigDecimal("15.0");
    }

    private BigDecimal incomeTax(BigDecimal gain, TaxKind kind, long days) {
        if (kind != TaxKind.REGRESSIVE || gain.signum() <= 0) {
            return BigDecimal.ZERO;
        }
        return gain.multiply(incomeTaxRate(days)).divide(HUNDRED, 2,
                RoundingMode.HALF_UP);
    }

    /** IOF regressivo somente sobre o rendimento, nos primeiros 29 dias. */
    private BigDecimal iof(BigDecimal gain, TaxKind kind, long days) {
        if (kind != TaxKind.REGRESSIVE || gain.signum() <= 0
                || days >= 30 || days <= 0) {
            return BigDecimal.ZERO;
        }
        int rate = IOF_TABLE[(int) days];
        return gain.multiply(BigDecimal.valueOf(rate)).divide(HUNDRED, 2,
                RoundingMode.HALF_UP);
    }

    private void addBracket(List<FixedIncomeDtos.TaxBracket> brackets,
                            Contribution contribution, BigDecimal gain,
                            BigDecimal iofAmount, BigDecimal taxAmount, long days) {
        if (iofAmount.signum() > 0) {
            brackets.add(new FixedIncomeDtos.TaxBracket(
                    "IOF (" + days + " dia" + (days == 1 ? "" : "s") + ")",
                    0, 29, iofRate(days), gain, iofAmount));
            return;
        }
        String label = days <= 180 ? "Até 180 dias"
                : days <= 360 ? "181 a 360 dias"
                : days <= 720 ? "361 a 720 dias" : "Acima de 720 dias";
        long from = days <= 180 ? 0 : days <= 360 ? 181 : days <= 720 ? 361 : 721;
        long to = days <= 180 ? 180 : days <= 360 ? 360 : days <= 720 ? 720 : Long.MAX_VALUE;
        int index = -1;
        for (int i = 0; i < brackets.size(); i++) {
            if (brackets.get(i).label().equals(label)) {
                index = i;
                break;
            }
        }
        if (index >= 0) {
            FixedIncomeDtos.TaxBracket existing = brackets.get(index);
            brackets.set(index, new FixedIncomeDtos.TaxBracket(label, from, to,
                    existing.ratePercent(),
                    existing.yieldAmount().add(gain),
                    existing.taxAmount().add(taxAmount)));
        } else {
            brackets.add(new FixedIncomeDtos.TaxBracket(label, from, to,
                    incomeTaxRate(days), gain, taxAmount));
        }
    }

    private BigDecimal iofRate(long days) {
        if (days >= 30 || days <= 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(IOF_TABLE[(int) days]);
    }

    private BigDecimal costs(FixedIncomeDtos.FixedIncomeRequest request) {
        return request.costsAmount() == null ? BigDecimal.ZERO
                : money(request.costsAmount());
    }

    private List<String> assumptions(FixedIncomeDtos.FixedIncomeRequest request,
                                     Term term, TaxKind kind) {
        List<String> list = new ArrayList<>();
        list.add(term.convention());
        list.add("Aporte mensal no fim de cada mês; o aporte do último mês não rende.");
        list.add("Taxa anual efetiva convertida para mensal por capitalização composta.");
        list.add("IR regressivo calculado por aporte, conforme os dias corridos de cada "
                + "aplicação até o resgate (22,5% / 20% / 17,5% / 15%).");
        switch (request.product()) {
            case CDB -> list.add("CDB tributado pela tabela regressiva; IOF sobre o "
                    + "rendimento em resgates com menos de 30 dias.");
            case TREASURY_SELIC -> list.add("Tesouro Selic tributado pela tabela regressiva; "
                    + "IOF sobre o rendimento em resgates com menos de 30 dias. Taxa de "
                    + "custódia da B3 e marcação a mercado não estão incluídas.");
            case PREFIXED -> list.add("Título prefixado: IR regressivo e IOF; venda antecipada "
                    + "pode sofrer marcação a mercado, não modelada aqui.");
            case SAVINGS -> list.add("Poupança isenta de IR e IOF, com regra própria: "
                    + "0,5% ao mês + TR quando a Selic informada supera 8,5% ao ano; "
                    + "70% da Selic + TR caso contrário.");
            case CDI, SELIC -> list.add("CDI e Selic são índices de referência, não produtos "
                    + "investíveis: a simulação não aplica IR/IOF. Para um produto tributado, "
                    + "use CDB, Tesouro Selic ou Prefixado.");
        }
        list.add("IOF: tabela regressiva de 96% (1 dia) a 3% (29 dias); isento a partir de "
                + "30 dias.");
        list.add("Custos informados são deduzidos uma única vez no resgate; taxas de "
                + "custódia, come-cotas e outras despesas não são estimadas.");
        list.add("Poder de compra deflacionado pela inflação informada, em dias corridos/365,25.");
        return list;
    }

    private String treatment(FixedIncomeDtos.Product product) {
        return switch (product) {
            case CDB -> "CDB pós-fixado ou híbrido, tributado pela tabela regressiva.";
            case TREASURY_SELIC -> "Tesouro Selic, tributado pela tabela regressiva; "
                    + "custódia e marcação a mercado não incluídas.";
            case PREFIXED -> "Título prefixado, tributado pela tabela regressiva.";
            case SAVINGS -> "Poupança com regra legal de remuneração e isenção de IR/IOF.";
            case CDI -> "Índice CDI: referência de rentabilidade, não produto investível.";
            case SELIC -> "Taxa Selic: referência de rentabilidade, não produto investível.";
        };
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
