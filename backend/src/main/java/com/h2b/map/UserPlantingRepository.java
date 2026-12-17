package com.h2b.map;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface UserPlantingRepository extends JpaRepository<UserPlanting, Long> {
    List<UserPlanting> findTop200ByOrderByCreatedAtDesc();

    List<UserPlanting> findByCreatedAtAfter(Instant cutoff);
}
