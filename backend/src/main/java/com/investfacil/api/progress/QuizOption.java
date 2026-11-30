package com.investfacil.api.progress;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Elemento da coluna jsonb {@code quiz_questions.options}. */
@Getter
@Setter
@NoArgsConstructor
public class QuizOption {

    private String text;

    private String explanation;

    public QuizOption(String text) {
        this.text = text;
    }

    public QuizOption(String text, String explanation) {
        this.text = text;
        this.explanation = explanation;
    }
}
