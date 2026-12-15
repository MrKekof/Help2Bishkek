package com.h2b.map;

import java.util.List;

public record MapDataResponse(
        List<NurseryPoint> nurseries,
        List<SmogZone> smogZones,
        List<UserPlanting> plantings
) {
}
