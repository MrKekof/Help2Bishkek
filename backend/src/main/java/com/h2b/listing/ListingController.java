package com.h2b.listing;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/listings")
@RequiredArgsConstructor
public class ListingController {

    private final ListingRepository listingRepository;

    @GetMapping
    public List<Listing> getAllListings() {
        return listingRepository.findAll();
    }

    @PostMapping("/preview")
    public Listing previewListing(@Valid @RequestBody ListingPreviewRequest request) {
        String category = (request.category() == null || request.category().isBlank())
                ? "Покупка в партнёрском сервисе"
                : request.category().trim();
        String district = (request.district() == null || request.district().isBlank())
                ? "Первомайский"
                : request.district().trim();
        String sellerName = (request.sellerName() == null || request.sellerName().isBlank())
                ? "Партнёр H2B Eco-Widget"
                : request.sellerName().trim();

        return Listing.builder()
                .id(0L)
                .title(request.title().trim())
                .description(request.description().trim())
                .priceKgs(request.priceKgs())
                .category(category)
                .district(district)
                .imageUrl("custom")
                .sellerName(sellerName)
                .build();
    }
}
