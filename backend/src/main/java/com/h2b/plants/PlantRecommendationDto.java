package com.h2b.plants;

public record PlantRecommendationDto(
        Long id,
        String name,
        int matchScore,
        String description,
        String sponsorName,
        String sponsorBadge,
        String reason,
        int smogTolerance,
        int droughtTolerance
) {
}
