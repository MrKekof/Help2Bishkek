package com.h2b.listing;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ListingPreviewRequest(
        @NotBlank(message = "Название объявления обязательно")
        @Size(max = 250, message = "Название слишком длинное")
        String title,
        @NotBlank(message = "Описание объявления обязательно")
        @Size(max = 1500, message = "Описание слишком длинное")
        String description,
        @NotNull(message = "Цена обязательна")
        @Min(value = 0, message = "Цена не может быть отрицательной")
        Integer priceKgs,
        @Size(max = 100)
        String category,
        @Size(max = 100)
        String district,
        @Size(max = 100)
        String sellerName
) {
}
