package com.h2b.eco;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EcoAnalyzeRequest(
        @NotBlank(message = "Название товара обязательно для анализа")
        @Size(max = 250, message = "Название слишком длинное")
        String title,
        @Size(max = 2000, message = "Описание слишком длинное")
        String description,
        @Min(value = 0, message = "Цена не может быть отрицательной")
        Integer priceKgs
) {
    public EcoAnalyzeRequest(String title, String description) {
        this(title, description, null);
    }
}
