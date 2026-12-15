package com.h2b.plants;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "bishkek_districts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BishkekDistrict {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(nullable = false)
    private Integer pm25Level;

    @Column(nullable = false)
    private String soilType;

    @Column(nullable = false)
    private String irrigationAccess;
}
