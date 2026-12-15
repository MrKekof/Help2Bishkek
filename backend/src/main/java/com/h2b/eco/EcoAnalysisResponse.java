package com.h2b.eco;

public record EcoAnalysisResponse(
        String impactClass,
        String impactLabelRu,
        double co2Kg,
        int ecoPoints,
        String explanation,
        int equivalentTrees,
        double confidence,
        String modelSource
) {
}
