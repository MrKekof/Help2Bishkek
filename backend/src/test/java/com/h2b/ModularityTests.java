package com.h2b;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

import static org.assertj.core.api.Assertions.assertThat;

class ModularityTests {

    @Test
    void verifiesModularStructure() {
        ApplicationModules modules = ApplicationModules.of(H2bApplication.class);
        modules.verify();

        assertThat(modules.getModuleByName("listing")).isPresent();
        assertThat(modules.getModuleByName("eco")).isPresent();
        assertThat(modules.getModuleByName("plants")).isPresent();
        assertThat(modules.getModuleByName("map")).isPresent();
    }
}
