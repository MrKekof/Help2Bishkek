# H2B — Help to Bishkek (Universal Eco-Widget)

> **Универсальный встраиваемый эко-виджет и API для программ лояльности (Бирге+ / Сеть «Азия»), девелоперов (Green Nexus / Elite House) и маркетплейсов, превращающий покупки в Бишкеке в безопасные посадки деревьев.**

- **Живое приложение (Vercel):** https://help2bishkek.vercel.app
- **Живой Backend API (Vercel Container):** https://help2bishkek-backend.vercel.app

[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](#)
[![Spring Boot 4.2](https://img.shields.io/badge/Spring%20Boot-4.2.0-brightgreen.svg)](#)
[![Spring Modulith 2.2](https://img.shields.io/badge/Spring%20Modulith-2.2.0-6db33f.svg)](#)
[![ONNX Runtime](https://img.shields.io/badge/ONNX%20Runtime-1.17.3-blue.svg)](#)
[![React + Leaflet](https://img.shields.io/badge/Frontend-React%20%2B%20Tailwind%20%2B%20Leaflet-22c55e.svg)](#)

---

## 1. Проблема Бишкека и концепция H2B

Бишкек ежегодно сталкивается с тремя взаимосвязанными барьерами на пути к озеленению:
1. **Зимний смог и высокий уровень PM2.5** (до 150–178 мкг/м³ в частном секторе и новостройках ж/м Арча-Бешик, Ак-Орго и вокруг ТЭЦ по данным мониторинга **MoveGreen**).
2. **Гибель неподходящих саженцев** — не каждая порода выживает в засушливом климате, на каменистых/глинистых почвах и без арычного полива.
3. **Страх штрафов и подземных коммуникаций (инсайт из опроса жителей)** — горожане хотят сажать деревья, но не знают, где посадка официально разрешена без риска повредить кабели, водопровод или газопровод.

**Решение H2B · Universal Eco-Widget** работает как лёгкий API-виджет для любого партнёрского приложения:
1. Покупатель совершает покупку у партнёра (чек в супермаркете **«Азия · Бирге+»**, отделка ПСО у **Green Nexus / Elite House**, товары маркетплейса).
2. **Классическая ML-модель ONNX** (без обёрток над GPT/LLM) в реальном времени оценивает углеродный след (кг CO₂), учитывает отрицания (*«без угля»*, *«без пластика»*), объём/цену и начисляет **«Зелёные баллы»** в кошелёк пользователя.
3. За начисленные баллы (45 б. за набор) подбираются **топ-3 подходящих растения** под район Бишкека с учётом зимнего индекса **PM2.5 (MoveGreen)**, почвы и полива, и выдаётся QR-купон со спонсором.
4. На интерактивной **карте Бишкека (OpenStreetMap + слой 2ГИС)** отображаются **официально разрешённые мэрией и «Бишкекзеленхозом» зоны посадки** с пошаговой инструкцией «Как посадить» и ссылкой в **2ГИС**, партнёрские питомники, зоны смога и посадки горожан.

---

## 2. Архитектура бэкенда (Spring Modulith)

Бэкенд в директории `backend/` реализован на **Spring Boot 4.2 + Spring Modulith 2.2** в корневом пакете `com.h2b` и разделён на **4 изолированных модуля** без перекрёстных зависимостей:

```mermaid
flowchart TB
    FE["Frontend (React + Vite + Tailwind + Leaflet)"]
    FE -->|REST /api/listings| M1["listing (Демо-покупки партнёров)"]
    FE -->|REST /api/eco| M2["eco (ONNX ML Инференс)"]
    FE -->|REST /api/plants| M3["plants (Скоринг MoveGreen PM2.5 + Почва)"]
    FE -->|REST /api/map| M4["map (Питомники, смог, посадки)"]

    M1 --> DB[(H2 In-Memory DB)]
    M2 --> ONNX["classifier.onnx & regressor.onnx"]
    M3 --> DB
    M4 --> DB
```

| Модуль | Пакет | Ответственность | Основные API эндпоинты |
| :--- | :--- | :--- | :--- |
| **`listing`** | `com.h2b.listing` | 12 демо-покупок партнёров (Азия · Бирге+, Green Nexus / Elite House, маркетплейсы) и валидация пользовательских чеков | `GET /api/listings`<br>`POST /api/listings/preview` |
| **`eco`** | `com.h2b.eco` | Загрузка `classifier.onnx` и `regressor.onnx`, нормализация текста и отрицаний, гранулярный поиск слова `б/у`, масштабирование CO₂ по объёму/цене, fallback-эвристика | `POST /api/eco/analyze` |
| **`plants`** | `com.h2b.plants` | Справочник 8 районов Бишкека (PM2.5 MoveGreen, почва, полив) и 7 пород растений, взвешенный скоринг `0.40·Smog + 0.35·Drought + 0.25·Soil` | `GET /api/plants/districts`<br>`GET /api/plants/recommend?district=...` |
| **`map`** | `com.h2b.map` | Хранение и выдача 5 питомников, 5 зон смога и посадок горожан с гео-валидацией границ Бишкека (`42.72..43.02`, `74.38..74.78`) и SQL-антиспамом | `GET /api/map/data`<br>`POST /api/map/plantings` |

Изоляция модулей проверяется автоматически юнит-тестом `ModularityTests`:
```java
ApplicationModules.of(H2bApplication.class).verify();
```

---

## 3. ML-пайплайн (`ml/`)

Используются **честные классические ML-алгоритмы** без вызовов внешних LLM API:

- **Датасет (`ml/dataset.csv`)**: **540** русско- и кыргызско-язычных примеров рынка Бишкека (сгенерированы `ml/generate_dataset.py` с `random.seed(42)`).
  - Колонки: `title`, `description`, `category`, `co2_kg`, `impact_class`, `eco_points`.
  - Классы (по **180** примеров на каждый):
    - `HIGH_IMPACT` — уголь Кара-Кече/Шабыркуль (`көмүр`), автошины, бензо-/дизель-генераторы, ДВС, бетон/цемент, одноразовый пластик.
    - `NEUTRAL` — повседневные чеки в ритейле («Азия · Бирге+»), одежда, книги, мелкая электроника, посуда.
    - `ECO_FRIENDLY` — эко-корзина в шоппере без пластика, энергоэффективная отделка ПСО и электрокотлы без угля (`Green Nexus / Elite House`), б/у техника, велосипеды, самокаты, саженцы.
- **Обучение (`ml/train.py`)**:
  - Единая нормализация текста и склейка отрицаний (`без_угля`, `без_бензина`, `без_пластика`, `без_дыма` и др.) синхронизированы между Python и Java (`OnnxEcoAnalyzerService.normalizeText`).
  - Разделение выборки `80/20` со стратификацией (`n_train = 432`, `n_test = 108`).
  - **Классификатор**: `TfidfVectorizer(max_features=1800, ngram_range=(1, 2))` + `LogisticRegression(max_iter=1000, C=2.0)`.
  - **Регрессор CO₂**: `TfidfVectorizer(max_features=1800, ngram_range=(1, 2))` + `Ridge(alpha=0.15)`.
- **Экспорт и инференс**:
  - Экспорт через `skl2onnx` (`zipmap=False`) в `backend/src/main/resources/models/classifier.onnx` и `regressor.onnx` и проверка паритета `scikit-learn` ↔ `onnxruntime`.

### Метрики качества (из `ml/metrics.json`)

| Модель / Задача | Алгоритм | Метрика | Значение на тесте (`n = 108`) |
| :--- | :--- | :--- | :---: |
| Классификация `impact_class` | `TF-IDF (1–2 n-grams) + LogisticRegression` | **Accuracy** | **1.0000** |
| Классификация `impact_class` | `TF-IDF (1–2 n-grams) + LogisticRegression` | **F1-score (weighted)** | **1.0000** |
| Оценка углеродного следа `co2_kg` | `TF-IDF (1–2 n-grams) + Ridge` | **MAE (кг CO₂)** | **18.6972** |

---

## 4. Структура репозитория

```text
Help2Bishkek/
├── ml/
│   ├── requirements.txt
│   ├── generate_dataset.py
│   ├── train.py
│   ├── dataset.csv
│   └── metrics.json
├── backend/
│   ├── Dockerfile              # Для Render / Railway (eclipse-temurin:21-jre-noble, порт 8080)
│   ├── Dockerfile.vercel       # Для Vercel Container Functions (eclipse-temurin:21-jre-noble, порт 80)
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/com/h2b/
│       │   ├── H2bApplication.java
│       │   ├── ApiExceptionHandler.java
│       │   ├── WebCorsConfig.java
│       │   ├── listing/
│       │   ├── eco/
│       │   ├── plants/
│       │   └── map/
│       ├── main/resources/
│       │   ├── application.yaml
│       │   └── models/
│       │       ├── classifier.onnx
│       │       └── regressor.onnx
│       └── test/java/com/h2b/
│           ├── ModularityTests.java
│           └── H2bApiIntegrationTests.java
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── vercel.json
│   ├── index.html
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── api.js
│       ├── App.jsx
│       ├── index.css
│       └── components/
│           ├── ListingVisual.jsx
│           └── BishkekMap.jsx
└── README.md
```

---

## 5. Локальный запуск

### Шаг 1. ML (перегенерация датасета и ONNX-моделей при необходимости)
```bash
cd ml
pip install -r requirements.txt
python generate_dataset.py
python train.py
```

### Шаг 2. Backend (Spring Boot + ONNX Runtime, порт `8080`)
```bash
cd backend
./mvnw test          # На Windows: .\mvnw.cmd test
./mvnw spring-boot:run
```

### Шаг 3. Frontend (React + Vite + Leaflet, порт `5173`)
```bash
cd frontend
npm install          # На Windows при политике PowerShell: npm.cmd install
npm run dev
```

---

## 6. Деплой

Оба компонента задеплоены на **Vercel** из этого репозитория:
- **Backend (`Root Directory: backend`)**: собирается автоматически по `backend/Dockerfile.vercel` (multi-stage Maven → `eclipse-temurin:21-jre-noble` с glibc для нативной `libonnxruntime.so`). Также есть `backend/Dockerfile` (`eclipse-temurin:21-jre-noble`, порт `8080`) для Render / Railway. Консоль H2 по умолчанию выключена (`H2_CONSOLE_ENABLED:false`), а ошибки валидации возвращаются в едином формате JSON через `ApiExceptionHandler`.
- **Frontend (`Root Directory: frontend`)**: React + Vite + Tailwind v4 с переключателем светлой и тёмной темы, векторным favicon (`/favicon.svg`), защитой попапов карты от XSS (`escapeHtml`), `frontend/vercel.json` и переменной окружения `VITE_API_URL=https://help2bishkek-backend.vercel.app`.
