package com.h2b.plants;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/plants")
@RequiredArgsConstructor
public class PlantController {

    private final PlantRecommendationService recommendationService;

    @GetMapping("/districts")
    public List<BishkekDistrict> getDistricts() {
        return recommendationService.getAllDistricts();
    }

    @GetMapping("/recommend")
    public List<PlantRecommendationDto> recommend(@RequestParam String district) {
        return recommendationService.recommendForDistrict(district);
    }
}
