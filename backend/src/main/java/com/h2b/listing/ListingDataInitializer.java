package com.h2b.listing;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class ListingDataInitializer implements CommandLineRunner {

    private final ListingRepository listingRepository;

    @Override
    public void run(String... args) {
        if (listingRepository.count() > 0) {
            return;
        }

        listingRepository.saveAll(List.of(
                Listing.builder()
                        .title("Уголь Кара-Кече 1 тонна")
                        .description("Сухой отборный уголь комок с разреза Кара-Кече. Высокая теплоотдача для печного отопления, доставка ЗИЛ по ж/м Арча-Бешик и Бишкеку.")
                        .priceKgs(6800)
                        .category("Топливо · Маркетплейс")
                        .district("ж/м Арча-Бешик")
                        .imageUrl("coal")
                        .sellerName("Нурбек Топливо")
                        .build(),
                Listing.builder()
                        .title("Корзина «Азия · Бирге+» в эко-шоппере")
                        .description("Фермерские продукты по карте лояльности Бирге+ в сети Азия в многоразовый эко-шоппер без пластиковых пакетов.")
                        .priceKgs(2150)
                        .category("Ритейл · Бирге+ / Азия")
                        .district("Октябрьский")
                        .imageUrl("grocery")
                        .sellerName("Гипермаркет Азия · Бирге+")
                        .build(),
                Listing.builder()
                        .title("Эко-отделка ПСО 65 м² с рекуперацией")
                        .description("Энергоэффективное утепление квартиры и электрокотёл без угля и без дыма в новом зелёном ЖК от девелопера.")
                        .priceKgs(185000)
                        .category("Девелопмент · Green Nexus")
                        .district("мкр. Джал")
                        .imageUrl("building")
                        .sellerName("Green Nexus / Elite House")
                        .build(),
                Listing.builder()
                        .title("Б/у ноутбук Lenovo ThinkPad")
                        .description("Корпоративный б/у ноутбук Lenovo ThinkPad T14, SSD 512 ГБ, ОЗУ 16 ГБ. Полностью исправен, второе дыхание технике без переплат.")
                        .priceKgs(32000)
                        .category("Б/у электроника")
                        .district("Октябрьский")
                        .imageUrl("laptop")
                        .sellerName("Айдана Tech")
                        .build(),
                Listing.builder()
                        .title("Цемент М400 Кант 50 мешков на стройку")
                        .description("Свежая партия цемента и стройматериалов с завода для фундамента и кладки, отгрузка грузовым авто по Ленинскому району.")
                        .priceKgs(24500)
                        .category("Стройматериалы · Девелопмент")
                        .district("Ленинский")
                        .imageUrl("cement")
                        .sellerName("СтройБаза Elite")
                        .build(),
                Listing.builder()
                        .title("Чек супермаркет «Азия»: продукты на неделю")
                        .description("Еженедельный чек по карте Бирге+ в супермаркете Азия: молоко, хлеб, крупы, чай и бытовые товары в стандартной упаковке.")
                        .priceKgs(3400)
                        .category("Ритейл · Бирге+ / Азия")
                        .district("Первомайский")
                        .imageUrl("grocery")
                        .sellerName("Сеть Азия · Бирге+")
                        .build(),
                Listing.builder()
                        .title("Зимние шины R16 комплект")
                        .description("Комплект из 4 зимних автошин R16 205/55, мягкая липучка, остаток протектора 6 мм. Осмотр на авторынке Кудайберген.")
                        .priceKgs(14500)
                        .category("Автошины")
                        .district("Ленинский")
                        .imageUrl("tires")
                        .sellerName("Кудайберген Авто")
                        .build(),
                Listing.builder()
                        .title("Горный велосипед б/у")
                        .description("Алюминиевая рама 27.5, переключатели Shimano 21 скорость, отличное состояние. Удобно ездить по Бишкеку без пробок и выхлопов.")
                        .priceKgs(16000)
                        .category("Эко-транспорт")
                        .district("Первомайский")
                        .imageUrl("bike")
                        .sellerName("Эркин Вело")
                        .build(),
                Listing.builder()
                        .title("Айфон 13 б/у в отличном состоянии")
                        .description("128 ГБ, цвет Midnight, True Tone и Face ID работают идеально, АКБ 89%. Покупка б/у смартфона экономит ресурсы планеты.")
                        .priceKgs(36500)
                        .category("Б/у смартфоны")
                        .district("мкр. Джал")
                        .imageUrl("phone")
                        .sellerName("Тимур ЦУМ")
                        .build(),
                Listing.builder()
                        .title("Бензиновый генератор 3 кВт")
                        .description("Надёжный бензиновый генератор для резервного питания стройки или частного дома, расход 1.3 л/час на АИ-92, медная обмотка.")
                        .priceKgs(21500)
                        .category("Генераторы")
                        .district("ж/м Ак-Орго")
                        .imageUrl("generator")
                        .sellerName("СтройСнаб КГ")
                        .build(),
                Listing.builder()
                        .title("Электросамокат Xiaomi")
                        .description("Городской электросамокат Xiaomi Mi Scooter Pro 2 б/у, запас хода до 35 км, экологичный транспорт для поездок на работу без смога.")
                        .priceKgs(23000)
                        .category("Эко-транспорт")
                        .district("ж/м Кок-Жар")
                        .imageUrl("scooter")
                        .sellerName("Данияр EcoRide")
                        .build(),
                Listing.builder()
                        .title("Саженцы можжевельника для двора")
                        .description("Адаптированные к засухе и смогу Бишкека саженцы можжевельника казацкого с закрытой корневой системой. Поможем с посадкой.")
                        .priceKgs(650)
                        .category("Озеленение и эко")
                        .district("Октябрьский")
                        .imageUrl("plant")
                        .sellerName("Питомник Ала-Тоо")
                        .build()
        ));
    }
}
