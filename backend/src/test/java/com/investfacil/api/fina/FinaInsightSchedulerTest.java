package com.investfacil.api.fina;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaInsightSchedulerTest {

    @Test
    void respectsAutonomousCadenceAndAccountAge() {
        LocalDate monday = LocalDate.of(2026, 11, 30);
        LocalDate firstOfMonth = LocalDate.of(2026, 12, 1);

        assertFalse(FinaInsightScheduler.shouldRun(FinaInsightPeriod.DAILY, monday, 0));
        assertTrue(FinaInsightScheduler.shouldRun(FinaInsightPeriod.DAILY, monday, 1));
        assertFalse(FinaInsightScheduler.shouldRun(FinaInsightPeriod.WEEKLY, monday, 6));
        assertTrue(FinaInsightScheduler.shouldRun(FinaInsightPeriod.WEEKLY, monday, 7));
        assertFalse(FinaInsightScheduler.shouldRun(FinaInsightPeriod.MONTHLY, firstOfMonth, 29));
        assertTrue(FinaInsightScheduler.shouldRun(FinaInsightPeriod.MONTHLY, firstOfMonth, 30));
    }

    @Test
    void weeklyOnlyRunsOnMondaysAndMonthlyOnlyOnFirstDay() {
        LocalDate tuesday = LocalDate.of(2026, 12, 2);
        LocalDate secondDay = LocalDate.of(2026, 12, 2);

        assertFalse(FinaInsightScheduler.shouldRun(FinaInsightPeriod.WEEKLY, tuesday, 30));
        assertFalse(FinaInsightScheduler.shouldRun(FinaInsightPeriod.MONTHLY, secondDay, 60));
    }
}
