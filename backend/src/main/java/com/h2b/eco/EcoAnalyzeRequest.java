package com.h2b.eco;

import jakarta.validation.constraints.NotBlank;

public record EcoAnalyzeRequest(
        @NotBlank(message = "Название товара обязательно для анализа")
        String title,
        String description,
        Integer priceKgs
) {
    public EcoAnalyzeRequest(String title, String description) {
        this(title, description, null);
    }
}
