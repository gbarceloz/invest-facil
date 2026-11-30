package com.investfacil.api.fina;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.IsoFields;

/**
 * Cadência das análises autônomas da Fina. O usuário não escolhe quando elas
 * acontecem: o backend decide com base no tempo de conta e no calendário.
 */
public enum FinaInsightPeriod {
    DAILY,
    WEEKLY,
    MONTHLY;

    public String key(LocalDate date) {
        return switch (this) {
            case DAILY -> "day:" + date;
            case WEEKLY -> "week:" + date.get(IsoFields.WEEK_BASED_YEAR)
                    + "-" + String.format("%02d", date.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR));
            case MONTHLY -> "month:" + YearMonth.from(date);
        };
    }

    public String label() {
        return switch (this) {
            case DAILY -> "hoje";
            case WEEKLY -> "nesta semana";
            case MONTHLY -> "neste mês";
        };
    }

    public int minimumDaysSinceJoin() {
        return switch (this) {
            case DAILY -> 1;
            case WEEKLY -> 7;
            case MONTHLY -> 30;
        };
    }
}
