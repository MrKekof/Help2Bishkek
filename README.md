# H2B — Help to Bishkek

> **Эко-модуль для маркетплейса Lalafo, который превращает каждую покупку в Бишкеке в реальные посадки деревьев и саженцев.**

[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](#)
[![Spring Boot 4.2](https://img.shields.io/badge/Spring%20Boot-4.2.0-brightgreen.svg)](#)
[![Spring Modulith 2.2](https://img.shields.io/badge/Spring%20Modulith-2.2.0-6db33f.svg)](#)
[![ONNX Runtime](https://img.shields.io/badge/ONNX%20Runtime-1.17.3-blue.svg)](#)
[![React + Leaflet](https://img.shields.io/badge/Frontend-React%20%2B%20Tailwind%20%2B%20Leaflet-22c55e.svg)](#)

---

## 1. Проблема Бишкека и концепция H2B

Бишкек ежегодно сталкивается с двумя взаимосвязанными экологическими вызовами:
1. **Зимний смог и высокий уровень PM2.5** (до 150–180+ мкг/м³ в частном секторе и новостройках вроде ж/м Арча-Бешик и Ак-Орго из-за печного отопления углём, автотранспорта и выхлопов).
2. **Дефицит зелёных насаждений и гибель саженцев** — не каждое дерево приживается в засушливом климате, на каменистых/глинистых почвах и при ограниченном поливе.

**Решение H2B (Help to Bishkek)** встраивается прямо в пользовательский сценарий классифайда **Lalafo**:
1. Покупатель просматривает или создаёт объявление в стиле Lalafo (например: *«Уголь Кара-Кече 1 тонна»* или *«Б/у ноутбук Lenovo ThinkPad»*).
2. **Классическая ML-модель** (без GPT/LLM-обёрток!) в реальном времени оценивает углеродный след товара в кг CO₂, определяет класс воздействия и начисляет **«Зелёные баллы H2B»**.
3. За начисленные баллы пользователь выбирает свой район Бишкека и получает **топ-3 подходящих растения**, адаптированных под локальный PM2.5, тип почвы и полив, с купоном **«Подарено партнёром»**.
4. На интерактивной **карте Бишкека (OpenStreetMap + Leaflet)** отображаются партнёрские питомники, зоны смога и живые отметки посадок горожан — любой пользователь может добавить свою новую точку посадки.

---

## 2. Архитектура бэкенда (Spring Modulith)

Бэкенд в директории `backend/` реализован на **Spring Boot 4.2 + Spring Modulith 2.2** в корневом пакете `com.h2b` и разделён на **4 изолированных модуля** без перекрёстных зависимостей:

```mermaid
flowchart TB
    FE["Frontend (React + Vite + Tailwind + Leaflet)"]
    FE -->|REST /api/listings| M1["listing (Симулятор Lalafo)"]
    FE -->|REST /api/eco| M2["eco (ONNX ML Инференс)"]
    FE -->|REST /api/plants| M3["plants (Скоринг под районы Бишкека)"]
    FE -->|REST /api/map| M4["map (Питомники, смог, посадки)"]

    M1 --> DB[(H2 In-Memory DB)]
    M2 --> ONNX["classifier.onnx & regressor.onnx"]
    M3 --> DB
    M4 --> DB
```

| Модуль | Пакет | Ответственность | Основные API эндпоинты |
| :--- | :--- | :--- | :--- |
| **`listing`** | `com.h2b.listing` | Демо-объявления Бишкека (10 карточек Lalafo) и валидация пользовательских карточек | `GET /api/listings`<br>`POST /api/listings/preview` |
| **`eco`** | `com.h2b.eco` | Загрузка `classifier.onnx` и `regressor.onnx` при старте, нормализация текста, предсказание класса, CO₂ (кг) и «зелёных баллов», fallback-эвристика | `POST /api/eco/analyze` |
| **`plants`** | `com.h2b.plants` | Справочник 8 районов Бишкека и 7 видов растений, взвешенный скоринг совместимости (PM2.5, полив, почва) и спонсорские бейджи | `GET /api/plants/districts`<br>`GET /api/plants/recommend?district=...` |
| **`map`** | `com.h2b.map` | Хранение и выдача 5 питомников, 5 зон смога Бишкека и пользовательских посадок | `GET /api/map/data`<br>`POST /api/map/plantings` |

Изоляция модулей проверяется автоматически юнит-тестом `ModularityTests`:
```java
ApplicationModules.of(H2bApplication.class).verify();
```

---

## 3. ML-пайплайн (`ml/`)

В соответствии с требованиями жюри используются **честные классические ML-алгоритмы** без вызовов внешних LLM API:

- **Датасет (`ml/dataset.csv`)**: 450 реалистичных русскоязычных объявлений для рынка Бишкека и Lalafo (сгенерированы скриптом `ml/generate_dataset.py` с `random.seed(42)`).
  - Колонки: `title`, `description`, `category`, `co2_kg`, `impact_class`, `eco_points`.
  - Классы (по 150 примеров на каждый):
    - `HIGH_IMPACT` — уголь Кара-Кече/Шабыркуль, автошины, бензиновые/дизельные генераторы, старые ДВС, цемент/кирпич.
    - `NEUTRAL` — новая мелкая электроника и аксессуары, одежда с Дордоя, книги, посуда.
    - `ECO_FRIENDLY` — б/у ноутбуки и смартфоны, велосипеды, электросамокаты, деревянная мебель б/у, саженцы и солнечные панели.
- **Обучение (`ml/train.py`)**:
  - Единая нормализация текста (нижний регистр, удаление пунктуации, пробельная токенизация) синхронизирована между Python и Java (`OnnxEcoAnalyzerService.normalizeText`).
  - Разделение выборки `80/20` со стратификацией (`stratify=impact_class`, `n_train=360`, `n_test=90`).
  - **Классификатор**: `TfidfVectorizer(max_features=1000, ngram_range=(1, 2))` + `LogisticRegression(max_iter=1000, C=2.0)`.
  - **Регрессор CO₂**: `TfidfVectorizer(max_features=1000, ngram_range=(1, 2))` + `Ridge(alpha=0.15)`.
- **Экспорт и инференс**:
  - Экспорт через `skl2onnx` (`zipmap=False`) в `backend/src/main/resources/models/classifier.onnx` и `regressor.onnx`.
  - Валидация паритета `scikit-learn` ↔ `onnxruntime` на примерах из Бишкека.

### Метрики качества (из `ml/metrics.json`)

| Модель / Задача | Алгоритм | Метрика | Значение на тесте (`n = 90`) |
| :--- | :--- | :--- | :---: |
| Классификация `impact_class` | `TF-IDF (1–2 n-grams) + LogisticRegression` | **Accuracy** | **1.0000** |
| Классификация `impact_class` | `TF-IDF (1–2 n-grams) + LogisticRegression` | **F1-score (weighted)** | **1.0000** |
| Оценка углеродного следа `co2_kg` | `TF-IDF (1–2 n-grams) + Ridge` | **MAE (кг CO₂)** | **15.4765** |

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
│   ├── Dockerfile
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/com/h2b/
│       │   ├── H2bApplication.java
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
│   └── src/
│       ├── api.js
│       ├── App.jsx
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
База H2 автоматически заполняется демо-данными по Бишкеку при старте (`http://localhost:8080/api/listings`, консоль H2 доступна по `/h2-console`).

### Шаг 3. Frontend (React + Vite + Leaflet, порт `5173`)
```bash
cd frontend
npm install
npm run dev
```
Откройте `http://localhost:5173` в браузере. Для продакшен-сборки:
```bash
npm run build
```

---

## 6. Деплой

### Backend (Docker на Render / Railway)
1. В корневом каталоге сервиса укажите **`backend`** (или путь к `backend/Dockerfile`).
2. `backend/Dockerfile` использует multi-stage сборку (`maven:3.9-eclipse-temurin-21` → `eclipse-temurin:21-jre-alpine` с `libstdc++` и `gcompat` для нативного `onnxruntime`).
3. Приложение слушает `${PORT:8080}`, CORS для `/api/**` настроен в `WebCorsConfig`.

### Frontend (Vercel)
1. Импортируйте репозиторий в **Vercel** и укажите Root Directory: **`frontend`**.
2. В `frontend/vercel.json` настроены SPA rewrite-правила.
3. Добавьте переменную окружения:
   - `VITE_API_URL` = `https://<ваш-бэкенд>.onrender.com` (без завершающего `/`).
# Help2Bishkek
