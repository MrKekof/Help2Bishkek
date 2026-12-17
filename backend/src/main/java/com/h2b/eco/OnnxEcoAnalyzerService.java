package com.h2b.eco;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtException;
import ai.onnxruntime.OrtSession;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Slf4j
public class OnnxEcoAnalyzerService {

    private static final Pattern PUNCT_RE = Pattern.compile("[.,!?;:()\"'«»/\\\\-]+");
    private static final Pattern SPACE_RE = Pattern.compile("\\s+");
    private static final Pattern NEGATION_RE = Pattern.compile(
            "(?u)\\b(без|не)\\s+(угля|уголь|бензина|бензин|дизеля|дизель|пластика|пакетов|пакета|выхлопов|дыма|смога)\\b"
    );
    private static final Pattern TON_QTY_RE = Pattern.compile("(?u)\\b(\\d{1,4})\\s*(тонн[аы]?|т)\\b");
    private static final Pattern BAG_QTY_RE = Pattern.compile("(?u)\\b(\\d{1,4})\\s*мешк(?:а|ов|)?\\b");

    private OrtEnvironment env;
    private OrtSession classifierSession;
    private OrtSession regressorSession;
    private boolean onnxAvailable = false;

    @PostConstruct
    public void init() {
        try {
            ClassPathResource clfRes = new ClassPathResource("models/classifier.onnx");
            ClassPathResource regRes = new ClassPathResource("models/regressor.onnx");

            if (!clfRes.exists() || !regRes.exists()) {
                log.warn("ONNX models not found on classpath. Fallback eco-heuristic will be used.");
                return;
            }

            env = OrtEnvironment.getEnvironment();
            try (OrtSession.SessionOptions options = new OrtSession.SessionOptions()) {
                byte[] clfBytes = clfRes.getInputStream().readAllBytes();
                byte[] regBytes = regRes.getInputStream().readAllBytes();
                classifierSession = env.createSession(clfBytes, options);
                regressorSession = env.createSession(regBytes, options);
                onnxAvailable = true;
                log.info("Loaded ONNX ML models (classifier.onnx & regressor.onnx) successfully.");
            }
        } catch (IOException | OrtException | UnsatisfiedLinkError e) {
            log.warn("Failed to initialize ONNX Runtime sessions, falling back to heuristic: {}", e.getMessage());
            onnxAvailable = false;
        }
    }

    @PreDestroy
    public void cleanup() {
        closeQuietly(classifierSession);
        closeQuietly(regressorSession);
    }

    public boolean isOnnxAvailable() {
        return onnxAvailable;
    }

    public static String normalizeText(String raw) {
        if (raw == null) {
            return "";
        }
        String lower = raw.toLowerCase(Locale.ROOT);
        String noPunct = PUNCT_RE.matcher(lower).replaceAll(" ");
        String collapsed = SPACE_RE.matcher(noPunct).replaceAll(" ").trim();
        return NEGATION_RE.matcher(collapsed).replaceAll("$1_$2");
    }

    public EcoAnalysisResponse analyze(String title, String description) {
        return analyze(title, description, null);
    }

    public EcoAnalysisResponse analyze(String title, String description, Integer priceKgs) {
        String combined = (title == null ? "" : title) + " " + (description == null ? "" : description);
        String normalized = normalizeText(combined);

        if (onnxAvailable && classifierSession != null && regressorSession != null) {
            try {
                return analyzeWithOnnx(normalized, priceKgs);
            } catch (Exception e) {
                log.warn("ONNX inference failed, switching to fallback heuristic: {}", e.getMessage());
            }
        }
        return analyzeFallback(normalized, priceKgs);
    }

    private EcoAnalysisResponse analyzeWithOnnx(String normalized, Integer priceKgs) throws OrtException {
        String[][] inputData = new String[][]{{normalized}};

        String predictedClass;
        double confidence;
        try (OnnxTensor inputTensor = OnnxTensor.createTensor(env, inputData);
             OrtSession.Result clfResult = classifierSession.run(Map.of("text_input", inputTensor))) {
            predictedClass = extractLabel(clfResult.get(0).getValue());
            confidence = extractMaxProbability(clfResult.get(1).getValue());
        }

        double rawCo2;
        try (OnnxTensor inputTensor = OnnxTensor.createTensor(env, inputData);
             OrtSession.Result regResult = regressorSession.run(Map.of("text_input", inputTensor))) {
            rawCo2 = extractScalar(regResult.get(0).getValue());
        }

        if (confidence < 0.46
                && !containsWord(normalized, "бу")
                && !(" " + normalized + " ").contains(" б у ")
                && !containsAny(normalized,
                "уголь", "көмүр", "комур", "шин", "генератор", "дизел", "цемент", "бетон", "кирпич",
                "ноутбук", "велосипед", "самокат", "шоппер", "сажен", "рекуперац", "электрокот")) {
            predictedClass = "NEUTRAL";
            rawCo2 = 12.0;
        }

        double calibratedCo2 = calibrateCo2(predictedClass, rawCo2);
        double scaledCo2 = scaleCo2ByQuantityAndPrice(normalized, predictedClass, calibratedCo2, priceKgs);
        return buildResponse(normalized, predictedClass, scaledCo2, round2(confidence), "ONNX_ML");
    }

    public EcoAnalysisResponse analyzeFallback(String normalized) {
        return analyzeFallback(normalized, null);
    }

    public EcoAnalysisResponse analyzeFallback(String normalized, Integer priceKgs) {
        String text = normalizeText(normalized);
        String impactClass;
        double co2Kg;

        if (containsWord(text, "бу")
                || (" " + text + " ").contains(" б у ")
                || containsAny(text, "без_угля", "без_бензина", "без_дизеля", "без_пластика", "без_пакетов",
                "шоппер", "рекуперац", "энергоэффектив", "электрокот", "тепловой насос",
                "ноутбук", "thinkpad", "велосипед", "самокат",
                "электросамокат", "айфон", "смартфон", "деревян", "сажен", "можжевельник", "карагач",
                "солнеч", "многораз", "семена")) {
            impactClass = "ECO_FRIENDLY";
            co2Kg = -28.0;
        } else if (containsAny(text, "уголь", "көмүр", "комур", "кара кече", "шабыркуль", "шин", "резина",
                "генератор", "бензин", "дизел", "двигат", "двс", "цемент", "бетон", "кирпич", "битум", "автошин", "автомоб")) {
            impactClass = "HIGH_IMPACT";
            co2Kg = containsAny(text, "уголь", "көмүр", "комур", "кара кече", "шабыркуль") ? 280.0 : 145.0;
        } else {
            impactClass = "NEUTRAL";
            co2Kg = 14.5;
        }

        double scaledCo2 = scaleCo2ByQuantityAndPrice(text, impactClass, co2Kg, priceKgs);
        return buildResponse(text, impactClass, scaledCo2, 0.78, "FALLBACK_HEURISTIC");
    }

    private EcoAnalysisResponse buildResponse(
            String normalizedText,
            String impactClass,
            double co2Kg,
            double confidence,
            String source
    ) {
        double roundedCo2 = Math.round(co2Kg * 10.0) / 10.0;
        int equivalentTrees = Math.max(1, (int) Math.round(Math.abs(roundedCo2) / 21.0));

        return switch (impactClass) {
            case "HIGH_IMPACT" -> {
                int points = Math.max(35, Math.min(110, 30 + (int) Math.round(roundedCo2 * 0.08)));
                yield new EcoAnalysisResponse(
                        "HIGH_IMPACT",
                        "Высокий углеродный след",
                        roundedCo2,
                        points,
                        String.format(Locale.ROOT,
                                "Покупка создаёт около %.1f кг CO₂-эквивалента и усиливает нагрузку на воздух Бишкека. Чтобы компенсировать этот след (~%d саженцев), H2B начислил %d зелёных баллов на бесплатные семена.",
                                roundedCo2, equivalentTrees, points),
                        equivalentTrees,
                        confidence,
                        source
                );
            }
            case "ECO_FRIENDLY" -> {
                int points = Math.max(95, Math.min(220, 90 + (int) Math.round(Math.abs(roundedCo2) * 1.4)));
                String reasonPrefix = containsAny(normalizedText, "шоппер", "без_пластика", "без_пакетов", "азия", "бирге")
                        ? "Эко-покупка без одноразового пластика"
                        : containsAny(normalizedText, "рекуперац", "энергоэффектив", "электрокот", "солнеч", "псо")
                        ? "Энергоэффективный выбор без угля и дыма"
                        : "Осознанный выбор (повторное использование или эко-транспорт)";
                yield new EcoAnalysisResponse(
                        "ECO_FRIENDLY",
                        "Эко-покупка (снижение CO₂)",
                        roundedCo2,
                        points,
                        String.format(Locale.ROOT,
                                "%s предотвращает ~%.1f кг выбросов CO₂ (как работа %d деревьев). Начислен повышенный бонус — %d зелёных баллов на озеленение Бишкека!",
                                reasonPrefix, Math.abs(roundedCo2), equivalentTrees, points),
                        equivalentTrees,
                        confidence,
                        source
                );
            }
            default -> {
                int points = Math.max(20, Math.min(45, 18 + (int) Math.round(roundedCo2 * 0.5)));
                yield new EcoAnalysisResponse(
                        "NEUTRAL",
                        "Нейтральное воздействие",
                        roundedCo2,
                        points,
                        String.format(Locale.ROOT,
                                "Умеренный углеродный след (~%.1f кг CO₂). Даже повседневную покупку можно сделать полезной для города — заберите %d зелёных баллов и высадите растение в разрешённой зоне Бишкека.",
                                roundedCo2, points),
                        equivalentTrees,
                        confidence,
                        source
                );
            }
        };
    }

    private static double scaleCo2ByQuantityAndPrice(
            String normalizedText,
            String impactClass,
            double baseCo2,
            Integer priceKgs
    ) {
        double multiplier = 1.0;

        Matcher tonMatcher = TON_QTY_RE.matcher(normalizedText);
        if (tonMatcher.find()) {
            int tons = Integer.parseInt(tonMatcher.group(1));
            if (tons > 1) {
                multiplier *= 1.0 + Math.min(3.0, (tons - 1) * 0.45);
            }
        } else {
            Matcher bagMatcher = BAG_QTY_RE.matcher(normalizedText);
            if (bagMatcher.find()) {
                int bags = Integer.parseInt(bagMatcher.group(1));
                if (bags <= 3) {
                    multiplier *= 0.35;
                } else if (bags >= 30) {
                    multiplier *= 1.25;
                }
            }
        }

        if (priceKgs != null) {
            if (priceKgs > 0 && priceKgs < 500) {
                multiplier *= 0.65;
            } else if (priceKgs >= 80_000) {
                multiplier *= 1.35;
            }
        }

        double scaled = baseCo2 * multiplier;
        return switch (impactClass) {
            case "HIGH_IMPACT" -> Math.max(35.0, Math.min(1200.0, scaled));
            case "ECO_FRIENDLY" -> Math.min(-5.0, Math.max(-120.0, scaled));
            default -> Math.max(3.0, Math.min(45.0, scaled));
        };
    }

    private static double calibrateCo2(String impactClass, double rawCo2) {
        return switch (impactClass) {
            case "HIGH_IMPACT" -> Math.max(55.0, Math.min(450.0, rawCo2));
            case "ECO_FRIENDLY" -> Math.min(-4.0, Math.max(-65.0, rawCo2));
            default -> Math.max(4.0, Math.min(35.0, rawCo2));
        };
    }

    private static String extractLabel(Object value) {
        if (value instanceof String[] arr && arr.length > 0) {
            return arr[0];
        }
        if (value instanceof String[][] arr && arr.length > 0 && arr[0].length > 0) {
            return arr[0][0];
        }
        return String.valueOf(value);
    }

    private static double extractMaxProbability(Object value) {
        double max = 0.0;
        if (value instanceof float[][] matrix && matrix.length > 0) {
            for (float p : matrix[0]) {
                max = Math.max(max, p);
            }
            return max;
        }
        if (value instanceof float[] arr) {
            for (float p : arr) {
                max = Math.max(max, p);
            }
            return max;
        }
        if (value instanceof double[][] matrix && matrix.length > 0) {
            for (double p : matrix[0]) {
                max = Math.max(max, p);
            }
            return max;
        }
        return 0.75;
    }

    private static double extractScalar(Object value) {
        if (value instanceof float[][] matrix && matrix.length > 0 && matrix[0].length > 0) {
            return matrix[0][0];
        }
        if (value instanceof float[] arr && arr.length > 0) {
            return arr[0];
        }
        if (value instanceof double[][] matrix && matrix.length > 0 && matrix[0].length > 0) {
            return matrix[0][0];
        }
        if (value instanceof double[] arr && arr.length > 0) {
            return arr[0];
        }
        return 15.0;
    }

    private static boolean containsAny(String text, String... tokens) {
        for (String token : tokens) {
            if (text.contains(token)) {
                return true;
            }
        }
        return false;
    }

    private static boolean containsWord(String normalizedText, String... words) {
        String padded = " " + normalizedText + " ";
        for (String word : words) {
            if (padded.contains(" " + word + " ")) {
                return true;
            }
        }
        return false;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private static void closeQuietly(OrtSession session) {
        if (session != null) {
            try {
                session.close();
            } catch (OrtException ignored) {
            }
        }
    }
}
