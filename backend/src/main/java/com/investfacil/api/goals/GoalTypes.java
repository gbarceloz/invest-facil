package com.investfacil.api.goals;

public final class GoalTypes {

    private GoalTypes() {
    }

    public enum Category {
        EMERGENCY, SAVINGS, PURCHASE, EDUCATION, TRAVEL, DEBT, INVESTMENT, CUSTOM
    }

    public enum Priority {
        LOW, MEDIUM, HIGH
    }

    public enum Status {
        ACTIVE, PAUSED, COMPLETED
    }

    public enum EntryKind {
        CONTRIBUTION, WITHDRAWAL
    }
}
