package com.h2b.listing;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ListingPreviewRequest(
        @NotBlank(message = "Название объявления обязательно")
        String title,
        @NotBlank(message = "Описание объявления обязательно")
        String description,
        @NotNull(message = "Цена обязательна")
        @Min(value = 0, message = "Цена не может быть отрицательной")
        Integer priceKgs,
        String category,
        String district,
        String sellerName
) {
}
