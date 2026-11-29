package com.investfacil.api.simulator;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class FixedIncomeService {

    private static final MathContext MC = new MathContext(16, RoundingMode.HALF_UP);

    public FixedIncomeDtos.FixedIncomeResult calculate(FixedIncomeDtos.FixedIncomeRequest request) {
        BigDecimal annual = annualEffective(request);
        double annualDouble = annual.doubleValue() / 100.0;
        double monthlyDouble = Math.pow(1.0 + annualDouble, 1.0 / 12.0) - 1.0;
        BigDecimal monthly = BigDecimal.valueOf(monthlyDouble * 100.0)
                .setScale(6, RoundingMode.HALF_UP);

        BigDecimal balance = request.initialAmount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal invested = request.initialAmount().setScale(2, RoundingMode.HALF_UP);
        List<FixedIncomeDtos.Point> series = new ArrayList<>();
        series.add(new FixedIncomeDtos.Point(0, invested, balance, balance));

        BigDecimal monthlyContribution = request.monthlyContribution()
                .setScale(2, RoundingMode.HALF_UP);
        for (int month = 1; month <= request.months(); month++) {
            balance = balance.multiply(BigDecimal.ONE.add(
                            BigDecimal.valueOf(monthlyDouble)), MC)
                    .setScale(2, RoundingMode.HALF_UP)
                    .add(monthlyContribution);
            invested = invested.add(monthlyContribution);
            series.add(new FixedIncomeDtos.Point(month, invested, balance,
                    estimatedNet(balance, invested, request, month)));
        }

        BigDecimal gross = balance;
        BigDecimal grossYield = gross.subtract(invested).max(BigDecimal.ZERO);
        BigDecimal taxRate = taxRate(request.product(), request.months());
        BigDecimal tax = grossYield.multiply(taxRate)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal costs = request.costsAmount() == null
                ? BigDecimal.ZERO : request.costsAmount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal net = gross.subtract(tax).subtract(costs).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal netYield = net.subtract(invested);
        BigDecimal inflation = request.inflationPercent() == null
                ? BigDecimal.ZERO : request.inflationPercent();
        BigDecimal deflator = BigDecimal.valueOf(Math.pow(
                1.0 + inflation.doubleValue() / 100.0, request.months() / 12.0));
        BigDecimal realNet = deflator.signum() == 0 ? net
                : net.divide(deflator, 2, RoundingMode.HALF_UP);

        return new FixedIncomeDtos.FixedIncomeResult(
                request.product(), annual.setScale(3, RoundingMode.HALF_UP), monthly,
                invested, gross, grossYield, taxRate, tax, costs, net, netYield, realNet,
                series, assumptions(request), "Taxa informada manualmente; sem cotação automática.",
                "Simulação educativa. Não representa rentabilidade garantida, oferta de produto "
                        + "ou recomendação. Impostos e custos são estimativas parametrizadas.");
    }

    private BigDecimal annualEffective(FixedIncomeDtos.FixedIncomeRequest request) {
        BigDecimal rate = request.annualRatePercent();
        if (request.product() == FixedIncomeDtos.Product.CDI
                && request.percentOfRate() != null) {
            double cdi = rate.doubleValue() / 100.0;
            double effective = Math.pow(1.0 + cdi,
                    request.percentOfRate().doubleValue() / 100.0) - 1.0;
            return BigDecimal.valueOf(effective * 100.0);
        }
        return rate;
    }

    private BigDecimal estimatedNet(BigDecimal gross, BigDecimal invested,
                                    FixedIncomeDtos.FixedIncomeRequest request, int month) {
        BigDecimal gain = gross.subtract(invested).max(BigDecimal.ZERO);
        BigDecimal tax = gain.multiply(taxRate(request.product(), month))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        return gross.subtract(tax).max(BigDecimal.ZERO);
    }

    private BigDecimal taxRate(FixedIncomeDtos.Product product, int months) {
        if (product == FixedIncomeDtos.Product.SAVINGS
                || product == FixedIncomeDtos.Product.CDI
                || product == FixedIncomeDtos.Product.SELIC) {
            return BigDecimal.ZERO;
        }
        if (months <= 6) return BigDecimal.valueOf(22.5);
        if (months <= 12) return BigDecimal.valueOf(20.0);
        if (months <= 24) return BigDecimal.valueOf(17.5);
        return BigDecimal.valueOf(15.0);
    }

    private List<String> assumptions(FixedIncomeDtos.FixedIncomeRequest request) {
        List<String> list = new ArrayList<>();
        list.add("Aporte mensal no fim de cada mês, sem rendimento no mês do aporte.");
        list.add("Taxa anual efetiva convertida para mensal por capitalização composta.");
        if (request.product() == FixedIncomeDtos.Product.CDI) {
            list.add("CDI informado manualmente; percentual aplicado de forma efetiva, não linear.");
        }
        if (request.product() == FixedIncomeDtos.Product.SAVINGS) {
            list.add("Poupança simulada com a taxa anual informada; a regra oficial pode variar.");
        }
        list.add("Tributação regressiva estimada para CDB/Tesouro Selic; CDI/SELIC tratados como referência.");
        list.add("IOF, isenções específicas, taxas de custódia e come-cotas não estão incluídos.");
        return list;
    }
}
