package com.h2b.map;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreatePlantingRequest(
        @NotNull(message = "Широта обязательна")
        Double lat,
        @NotNull(message = "Долгота обязательна")
        Double lng,
        @NotBlank(message = "Укажите район")
        String district,
        @NotBlank(message = "Укажите растение")
        String plantName,
        @NotBlank(message = "Укажите имя")
        String authorName,
        String comment
) {
}
