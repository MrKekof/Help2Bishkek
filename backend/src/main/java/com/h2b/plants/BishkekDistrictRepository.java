package com.h2b.plants;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BishkekDistrictRepository extends JpaRepository<BishkekDistrict, Long> {
    Optional<BishkekDistrict> findByNameIgnoreCase(String name);
}
