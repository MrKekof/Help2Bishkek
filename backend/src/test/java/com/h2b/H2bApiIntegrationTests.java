package com.h2b;

import com.h2b.eco.EcoAnalysisResponse;
import com.h2b.eco.OnnxEcoAnalyzerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class H2bApiIntegrationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private OnnxEcoAnalyzerService ecoAnalyzerService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void listingsEndpointsWorkAndReturnSeededBishkekItems() throws Exception {
        mockMvc.perform(get("/api/listings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(8))))
                .andExpect(jsonPath("$[0].title", containsString("Кара-Кече")));

        mockMvc.perform(post("/api/listings/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Б/у монитор Dell 24",
                                  "description": "Отличное состояние, для учёбы и работы в мкр. Джал",
                                  "priceKgs": 8500
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Б/у монитор Dell 24")))
                .andExpect(jsonPath("$.priceKgs", is(8500)))
                .andExpect(jsonPath("$.sellerName", not(containsString("Lalafo"))));

        mockMvc.perform(post("/api/listings/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "",
                                  "description": "",
                                  "priceKgs": -10
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void onnxEcoAnalyzerClassifiesBishkekListingsCorrectly() throws Exception {
        mockMvc.perform(post("/api/eco/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Уголь Кара-Кече 1 тонна",
                                  "description": "Сухой отборный уголь с доставкой в ж/м Арча-Бешик"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.impactClass", is("HIGH_IMPACT")))
                .andExpect(jsonPath("$.modelSource", is("ONNX_ML")));

        mockMvc.perform(post("/api/eco/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Б/у ноутбук Lenovo ThinkPad",
                                  "description": "Корпоративный б/у ноутбук в отличном состоянии, SSD 512 ГБ"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.impactClass", is("ECO_FRIENDLY")))
                .andExpect(jsonPath("$.ecoPoints", greaterThanOrEqualTo(100)))
                .andExpect(jsonPath("$.modelSource", is("ONNX_ML")));

        mockMvc.perform(post("/api/eco/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Электрокотёл отопления дома",
                                  "description": "Чистое отопление без угля и без бензина в частном доме"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.impactClass", is("ECO_FRIENDLY")))
                .andExpect(jsonPath("$.modelSource", is("ONNX_ML")));

        mockMvc.perform(post("/api/eco/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Уголь 999999999999 тонн",
                                  "description": "Проверка защиты от переполнения числа тонн"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.impactClass", is("HIGH_IMPACT")));

        mockMvc.perform(post("/api/eco/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Новый чехол для смартфона",
                                  "description": "Силиконовый защитный чехол в упаковке, мкр. Джал"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.impactClass", is("NEUTRAL")))
                .andExpect(jsonPath("$.modelSource", is("ONNX_ML")));

        mockMvc.perform(post("/api/eco/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Товар",
                                  "description": "Тест переполнения цены",
                                  "priceKgs": 99999999999999
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("JSON")));
    }

    @Test
    void fallbackHeuristicWorksWhenInvokedDirectly() {
        EcoAnalysisResponse coal = ecoAnalyzerService.analyzeFallback("уголь кара-кече 1 тонна");
        assertThat(coal.impactClass()).isEqualTo("HIGH_IMPACT");
        assertThat(coal.modelSource()).isEqualTo("FALLBACK_HEURISTIC");

        EcoAnalysisResponse bike = ecoAnalyzerService.analyzeFallback("горный велосипед б/у");
        assertThat(bike.impactClass()).isEqualTo("ECO_FRIENDLY");

        EcoAnalysisResponse bottleAndShoes = ecoAnalyzerService.analyzeFallback("пластиковая бутылка воды и новая обувь");
        assertThat(bottleAndShoes.impactClass()).isEqualTo("NEUTRAL");
    }

    @Test
    void plantsEndpointsReturnDistrictsAndTop3Recommendations() throws Exception {
        mockMvc.perform(get("/api/plants/districts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)));

        mockMvc.perform(get("/api/plants/recommend").param("district", "ж/м Ак-Орго"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].sponsorBadge", containsString("Подарено партнёром")));

        mockMvc.perform(get("/api/plants/recommend").param("district", "   "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("района")));

        mockMvc.perform(get("/api/plants/recommend"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("district")));
    }

    @Test
    void mapEndpointsReturnSeedDataAndPersistUserPlanting() throws Exception {
        mockMvc.perform(get("/api/map/data"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nurseries", hasSize(5)))
                .andExpect(jsonPath("$.smogZones", hasSize(5)))
                .andExpect(jsonPath("$.plantings", hasSize(greaterThanOrEqualTo(6))));

        mockMvc.perform(post("/api/map/plantings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "lat": 42.8746,
                                  "lng": 74.5698,
                                  "district": "Первомайский",
                                  "plantName": "Карагач (Вяз мелколистный)",
                                  "authorName": "Темирлан",
                                  "comment": "Тестовая посадка на проспекте Чуй"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorName", is("Темирлан")));

        mockMvc.perform(get("/api/map/data"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plantings[0].authorName", is("Темирлан")));

        mockMvc.perform(post("/api/map/plantings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "lat": 10.0,
                                  "lng": 10.0,
                                  "district": "Первомайский",
                                  "plantName": "Карагач",
                                  "authorName": "Хакер",
                                  "comment": "Вне Бишкека"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Бишкека")));
    }
}
