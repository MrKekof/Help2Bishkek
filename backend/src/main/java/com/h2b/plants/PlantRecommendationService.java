package com.h2b.plants;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PlantRecommendationService {

    private final BishkekDistrictRepository districtRepository;
    private final PlantSpeciesRepository plantRepository;

    public List<BishkekDistrict> getAllDistricts() {
        return districtRepository.findAll();
    }

    public List<PlantRecommendationDto> recommendForDistrict(String districtName) {
        String query = districtName == null ? "" : districtName.trim();
        if (query.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Укажите название района Бишкека"
            );
        }
        BishkekDistrict district = districtRepository.findByNameIgnoreCase(query)
                .or(() -> districtRepository.findAll().stream()
                        .filter(d -> d.getName().toLowerCase(Locale.ROOT).contains(query.toLowerCase(Locale.ROOT)))
                        .findFirst())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Район Бишкека не найден: " + districtName
                ));

        return plantRepository.findAll().stream()
                .map(plant -> scorePlant(district, plant))
                .sorted(Comparator.comparingInt(PlantRecommendationDto::matchScore).reversed())
                .limit(3)
                .toList();
    }

    private PlantRecommendationDto scorePlant(BishkekDistrict district, PlantSpecies plant) {
        double smogDemand = Math.max(3.0, Math.min(10.0, district.getPm25Level() / 17.5));
        double smogScore = plant.getSmogTolerance() >= smogDemand
                ? Math.min(100.0, 90.0 + (plant.getSmogTolerance() - smogDemand) * 2.5)
                : Math.max(40.0, 90.0 - (smogDemand - plant.getSmogTolerance()) * 14.0);

        double droughtNeed = switch (district.getIrrigationAccess().toLowerCase(Locale.ROOT)) {
            case "низкая" -> 9.0;
            case "средняя" -> 6.5;
            default -> 4.0;
        };
        double droughtScore = plant.getDroughtTolerance() >= droughtNeed
                ? Math.min(100.0, 90.0 + (plant.getDroughtTolerance() - droughtNeed) * 2.5)
                : Math.max(35.0, 90.0 - (droughtNeed - plant.getDroughtTolerance()) * 15.0);

        String districtSoil = district.getSoilType().toLowerCase(Locale.ROOT);
        String plantSoils = plant.getSoilCompatibility().toLowerCase(Locale.ROOT);
        double soilScore = 60.0;
        if (plantSoils.contains(districtSoil)) {
            soilScore = 98.0;
        } else if ((districtSoil.contains("суглин") && plantSoils.contains("суглин"))
                || (districtSoil.contains("камен") && plantSoils.contains("камен"))
                || (districtSoil.contains("глин") && plantSoils.contains("глин"))) {
            soilScore = 84.0;
        }

        int totalScore = (int) Math.round(0.40 * smogScore + 0.35 * droughtScore + 0.25 * soilScore);
        int clampedScore = Math.max(58, Math.min(99, totalScore));

        String reason = String.format(
                "Оптимально для %s: PM2.5 = %d мкг/м³ (устойчивость к смогу %d/10), почва «%s», полив: %s (засухоустойчивость %d/10).",
                district.getName(),
                district.getPm25Level(),
                plant.getSmogTolerance(),
                district.getSoilType(),
                district.getIrrigationAccess(),
                plant.getDroughtTolerance()
        );

        return new PlantRecommendationDto(
                plant.getId(),
                plant.getName(),
                clampedScore,
                plant.getDescription(),
                plant.getSponsorName(),
                "Подарено партнёром " + plant.getSponsorName(),
                reason,
                plant.getSmogTolerance(),
                plant.getDroughtTolerance()
        );
    }
}
