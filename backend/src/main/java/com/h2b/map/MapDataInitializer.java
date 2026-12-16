package com.h2b.map;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
@RequiredArgsConstructor
public class MapDataInitializer implements CommandLineRunner {

    private final NurseryPointRepository nurseryRepository;
    private final SmogZoneRepository smogZoneRepository;
    private final UserPlantingRepository plantingRepository;

    @Override
    public void run(String... args) {
        if (nurseryRepository.count() == 0) {
            nurseryRepository.saveAll(List.of(
                    NurseryPoint.builder()
                            .name("Ботанический сад им. Э. Гареева (H2B Пункт)")
                            .address("ул. Ахунбаева, 1А")
                            .district("Октябрьский")
                            .lat(42.8432)
                            .lng(74.6238)
                            .workingHours("Пн–Сб 09:00–17:30")
                            .availableSeeds("Карагач, Можжевельник казацкий, Ясень зелёный, Сирень персидская")
                            .sponsorName("Эко-фонд «Зелёный Бишкек»")
                            .build(),
                    NurseryPoint.builder()
                            .name("МП «Бишкекзеленхоз» (Центр выдачи)")
                            .address("ул. Ташкентская, 17")
                            .district("Первомайский")
                            .lat(42.8891)
                            .lng(74.5855)
                            .workingHours("Пн–Пт 08:30–17:00")
                            .availableSeeds("Тополь пирамидальный без пуха, Клён ясенелистный, Ясень зелёный, Карагач")
                            .sponsorName("БишкекЗеленхоз Партнёр")
                            .build(),
                    NurseryPoint.builder()
                            .name("Эко-хаб «Парк Ынтымак-2»")
                            .address("пр. Масалиева / Южная магистраль")
                            .district("Октябрьский")
                            .lat(42.8264)
                            .lng(74.5961)
                            .workingHours("Ежедневно 10:00–19:00")
                            .availableSeeds("Можжевельник казацкий, Сирень персидская, Газонная смесь «Бишкек-Зелень», Клён ясенелистный")
                            .sponsorName("MBank Green")
                            .build(),
                    NurseryPoint.builder()
                            .name("Питомник «Арча-Бешик Гринери»")
                            .address("ул. Чортекова, 114")
                            .district("ж/м Арча-Бешик")
                            .lat(42.8215)
                            .lng(74.5390)
                            .workingHours("Пн–Вс 09:00–18:00")
                            .availableSeeds("Карагач, Можжевельник казацкий, Газонная смесь «Бишкек-Зелень», Сирень персидская")
                            .sponsorName("Бирге+ & Сеть Азия Eco")
                            .build(),
                    NurseryPoint.builder()
                            .name("Эко-точка «Карагачёвая роща»")
                            .address("ул. Курманжан Датка / пр. Жибек Жолу")
                            .district("Свердловский")
                            .lat(42.9056)
                            .lng(74.6095)
                            .workingHours("Вт–Вс 09:30–17:30")
                            .availableSeeds("Карагач, Ясень зелёный, Клён ясенелистный, Сирень персидская")
                            .sponsorName("Green Nexus · Elite House")
                            .build()
            ));
        }

        if (smogZoneRepository.count() == 0) {
            smogZoneRepository.saveAll(List.of(
                    SmogZone.builder()
                            .name("Восточная промзона / ТЭЦ Бишкек")
                            .lat(42.8850)
                            .lng(74.6550)
                            .radiusMeters(1400)
                            .pm25Level(178)
                            .status("Критическая зона смога")
                            .description("Повышенная концентрация PM2.5. Требуются газоустойчивые деревья: карагач и ясень.")
                            .build(),
                    SmogZone.builder()
                            .name("Новостройки Арча-Бешик и Ак-Орго")
                            .lat(42.8240)
                            .lng(74.5250)
                            .radiusMeters(1650)
                            .pm25Level(165)
                            .status("Печное отопление и дефицит зелени")
                            .description("Высокая зимняя задымлённость и низкий полив — приоритет на засухоустойчивые саженцы.")
                            .build(),
                    SmogZone.builder()
                            .name("Район Ошского рынка и Западный узел")
                            .lat(42.8740)
                            .lng(74.5580)
                            .radiusMeters(1100)
                            .pm25Level(148)
                            .status("Транспортная нагрузка")
                            .description("Плотный автопоток и нехватка придорожных зелёных барьеров.")
                            .build(),
                    SmogZone.builder()
                            .name("Северный массив (Дордой / Аламедин)")
                            .lat(42.9280)
                            .lng(74.6180)
                            .radiusMeters(1450)
                            .pm25Level(154)
                            .status("Дефицит озеленения")
                            .description("Открытые ветровые коридоры, рекомендуется высадка живых изгородей и карагача.")
                            .build(),
                    SmogZone.builder()
                            .name("Деловой центр (Чуй / Абдрахманова)")
                            .lat(42.8760)
                            .lng(74.6070)
                            .radiusMeters(850)
                            .pm25Level(122)
                            .status("Повышенный выхлоп транспорта")
                            .description("Высокая плотность трафика в часы пик.")
                            .build()
            ));
        }

        if (plantingRepository.count() == 0) {
            Instant now = Instant.now();
            plantingRepository.saveAll(List.of(
                    UserPlanting.builder()
                            .lat(42.8330)
                            .lng(74.5410)
                            .district("ж/м Арча-Бешик")
                            .plantName("Карагач (Вяз мелколистный)")
                            .authorName("Азамат")
                            .comment("Посадили 3 саженца в разрешённой зоне мэрии после эко-покупки через виджет H2B!")
                            .createdAt(now.minus(5, ChronoUnit.DAYS))
                            .build(),
                    UserPlanting.builder()
                            .lat(42.8475)
                            .lng(74.5780)
                            .district("мкр. Джал")
                            .plantName("Можжевельник казацкий")
                            .authorName("Айгерим")
                            .comment("Обменяла зелёные баллы на саженцы в парке Ынтымак.")
                            .createdAt(now.minus(3, ChronoUnit.DAYS))
                            .build(),
                    UserPlanting.builder()
                            .lat(42.8710)
                            .lng(74.6220)
                            .district("Свердловский")
                            .plantName("Ясень зелёный")
                            .authorName("Бектур")
                            .comment("Озеленяем аллею возле школы №12.")
                            .createdAt(now.minus(2, ChronoUnit.DAYS))
                            .build(),
                    UserPlanting.builder()
                            .lat(42.8415)
                            .lng(74.6080)
                            .district("Октябрьский")
                            .plantName("Сирень персидская")
                            .authorName("Жибек")
                            .comment("Семена прижились отлично, поливаем через день.")
                            .createdAt(now.minus(1, ChronoUnit.DAYS))
                            .build(),
                    UserPlanting.builder()
                            .lat(42.8615)
                            .lng(74.5320)
                            .district("ж/м Ак-Орго")
                            .plantName("Газонная смесь «Бишкек-Зелень»")
                            .authorName("Улан")
                            .comment("Засеяли палисадник перед домом, чтобы было меньше пыли.")
                            .createdAt(now.minus(10, ChronoUnit.HOURS))
                            .build(),
                    UserPlanting.builder()
                            .lat(42.8835)
                            .lng(74.5940)
                            .district("Первомайский")
                            .plantName("Клён ясенелистный")
                            .authorName("Камила")
                            .comment("Высадили с соседями в честь субботника H2B.")
                            .createdAt(now.minus(3, ChronoUnit.HOURS))
                            .build()
            ));
        }
    }
}
