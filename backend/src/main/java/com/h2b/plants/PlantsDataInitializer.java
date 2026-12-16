package com.h2b.plants;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class PlantsDataInitializer implements CommandLineRunner {

    private final BishkekDistrictRepository districtRepository;
    private final PlantSpeciesRepository plantRepository;

    @Override
    public void run(String... args) {
        if (districtRepository.count() == 0) {
            districtRepository.saveAll(List.of(
                    BishkekDistrict.builder().name("Октябрьский").pm25Level(68).soilType("суглинистая").irrigationAccess("высокая").build(),
                    BishkekDistrict.builder().name("Ленинский").pm25Level(124).soilType("чернозёмно-суглинистая").irrigationAccess("средняя").build(),
                    BishkekDistrict.builder().name("Свердловский").pm25Level(138).soilType("солонцеватая").irrigationAccess("низкая").build(),
                    BishkekDistrict.builder().name("Первомайский").pm25Level(112).soilType("суглинистая").irrigationAccess("высокая").build(),
                    BishkekDistrict.builder().name("ж/м Арча-Бешик").pm25Level(165).soilType("каменистая").irrigationAccess("низкая").build(),
                    BishkekDistrict.builder().name("ж/м Ак-Орго").pm25Level(158).soilType("глинисто-песчаная").irrigationAccess("низкая").build(),
                    BishkekDistrict.builder().name("мкр. Джал").pm25Level(96).soilType("суглинистая").irrigationAccess("средняя").build(),
                    BishkekDistrict.builder().name("ж/м Кок-Жар").pm25Level(84).soilType("каменисто-суглинистая").irrigationAccess("средняя").build()
            ));
        }

        if (plantRepository.count() == 0) {
            plantRepository.saveAll(List.of(
                    PlantSpecies.builder()
                            .name("Карагач (Вяз мелколистный)")
                            .smogTolerance(10)
                            .droughtTolerance(10)
                            .soilCompatibility("каменистая, глинисто-песчаная, солонцеватая, суглинистая")
                            .description("Легендарное дерево Бишкека: выдерживает экстремальную засуху, жару и плотный зимний смог, активно задерживая частицы PM2.5.")
                            .sponsorName("Эко-фонд «Зелёный Бишкек»")
                            .build(),
                    PlantSpecies.builder()
                            .name("Можжевельник казацкий")
                            .smogTolerance(9)
                            .droughtTolerance(9)
                            .soilCompatibility("каменистая, каменисто-суглинистая, суглинистая")
                            .description("Вечнозелёный хвойный кустарник, выделяющий фитонциды круглый год и отлично закрепляющий склоны и дворы новостроек.")
                            .sponsorName("MBank Green")
                            .build(),
                    PlantSpecies.builder()
                            .name("Клён ясенелистный")
                            .smogTolerance(8)
                            .droughtTolerance(7)
                            .soilCompatibility("суглинистая, чернозёмно-суглинистая, глинисто-песчаная")
                            .description("Быстрорастущее лиственное дерево, создающее густую летнюю тень и снижающее температуру асфальта во дворах и вдоль улиц.")
                            .sponsorName("Бирге+ & Сеть Азия Eco")
                            .build(),
                    PlantSpecies.builder()
                            .name("Ясень зелёный")
                            .smogTolerance(9)
                            .droughtTolerance(7)
                            .soilCompatibility("суглинистая, чернозёмно-суглинистая, солонцеватая")
                            .description("Газоустойчивое парковое дерево с плотной кроной, хорошо очищает воздух от выхлопов вдоль городских магистралей.")
                            .sponsorName("Green Nexus · Elite House")
                            .build(),
                    PlantSpecies.builder()
                            .name("Тополь пирамидальный без пуха")
                            .smogTolerance(8)
                            .droughtTolerance(6)
                            .soilCompatibility("суглинистая, чернозёмно-суглинистая")
                            .description("Мужской селекционный сорт без аллергенного пуха; один из рекордсменов по поглощению углекислого газа и пыли при наличии арычного полива.")
                            .sponsorName("БишкекЗеленхоз Партнёр")
                            .build(),
                    PlantSpecies.builder()
                            .name("Газонная смесь «Бишкек-Зелень»")
                            .smogTolerance(6)
                            .droughtTolerance(8)
                            .soilCompatibility("глинисто-песчаная, суглинистая, каменисто-суглинистая")
                            .description("Засухоустойчивая смесь овсяницы и мятлика для придомовых участков: связывает пыль и защищает открытый грунт от эрозии.")
                            .sponsorName("Бакай Банк Эко")
                            .build(),
                    PlantSpecies.builder()
                            .name("Сирень персидская")
                            .smogTolerance(7)
                            .droughtTolerance(8)
                            .soilCompatibility("каменистая, каменисто-суглинистая, суглинистая, чернозёмно-суглинистая")
                            .description("Неприхотливый декоративный кустарник, устойчивый к городскому воздуху; украшает дворы и привлекает опылителей.")
                            .sponsorName("Beeline Green")
                            .build()
            ));
        }
    }
}
