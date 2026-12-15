package com.h2b.eco;

import jakarta.validation.constraints.NotBlank;

public record EcoAnalyzeRequest(
        @NotBlank(message = "Название товара обязательно для анализа")
        String title,
        String description
) {
}
