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
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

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
        String author = request.authorName().trim();
        Instant cutoff = Instant.now().minus(15, ChronoUnit.SECONDS);

        boolean recentDuplicate = plantingRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(p -> p.getCreatedAt().isAfter(cutoff))
                .anyMatch(p -> p.getAuthorName().equalsIgnoreCase(author)
                        && Math.abs(p.getLat() - request.lat()) < 0.0001
                        && Math.abs(p.getLng() - request.lng()) < 0.0001);
        if (recentDuplicate) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Посадка в этой точке уже только что отмечена"
            );
        }

        String comment = (request.comment() == null || request.comment().isBlank())
                ? "Посадка в безопасной зоне через H2B"
                : request.comment().trim();

        UserPlanting planting = UserPlanting.builder()
                .lat(request.lat())
                .lng(request.lng())
                .district(request.district().trim())
                .plantName(request.plantName().trim())
                .authorName(author)
                .comment(comment)
                .createdAt(Instant.now())
                .build();
        return plantingRepository.save(planting);
    }
}
