package com.h2b.map;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreatePlantingRequest(
        @NotNull(message = "Широта обязательна")
        @DecimalMin(value = "42.72", message = "Координаты должны быть в пределах Бишкека")
        @DecimalMax(value = "43.02", message = "Координаты должны быть в пределах Бишкека")
        Double lat,
        @NotNull(message = "Долгота обязательна")
        @DecimalMin(value = "74.38", message = "Координаты должны быть в пределах Бишкека")
        @DecimalMax(value = "74.78", message = "Координаты должны быть в пределах Бишкека")
        Double lng,
        @NotBlank(message = "Укажите район")
        @Size(max = 80, message = "Название района слишком длинное")
        String district,
        @NotBlank(message = "Укажите растение")
        @Size(max = 100, message = "Название растения слишком длинное")
        String plantName,
        @NotBlank(message = "Укажите имя")
        @Size(max = 60, message = "Имя слишком длинное")
        String authorName,
        @Size(max = 280, message = "Комментарий слишком длинный")
        String comment
) {
}
