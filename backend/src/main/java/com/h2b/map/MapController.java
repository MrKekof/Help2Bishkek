package com.h2b.map;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/map")
@RequiredArgsConstructor
public class MapController {

    private final NurseryPointRepository nurseryRepository;
    private final SmogZoneRepository smogZoneRepository;
    private final UserPlantingRepository plantingRepository;

    @GetMapping("/data")
    public MapDataResponse getMapData() {
        return new MapDataResponse(
                nurseryRepository.findAll(),
                smogZoneRepository.findAll(),
                plantingRepository.findAllByOrderByCreatedAtDesc()
        );
    }

    @PostMapping("/plantings")
    @ResponseStatus(HttpStatus.CREATED)
    public UserPlanting createPlanting(@Valid @RequestBody CreatePlantingRequest request) {
        String comment = (request.comment() == null || request.comment().isBlank())
                ? "Посадка через H2B"
                : request.comment().trim();

        UserPlanting planting = UserPlanting.builder()
                .lat(request.lat())
                .lng(request.lng())
                .district(request.district().trim())
                .plantName(request.plantName().trim())
                .authorName(request.authorName().trim())
                .comment(comment)
                .createdAt(Instant.now())
                .build();
        return plantingRepository.save(planting);
    }
}
