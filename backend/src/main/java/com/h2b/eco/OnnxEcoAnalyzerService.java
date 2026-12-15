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
import java.util.regex.Pattern;

@Service
@Slf4j
public class OnnxEcoAnalyzerService {

    private static final Pattern PUNCT_RE = Pattern.compile("[.,!?;:()\"'«»/\\\\-]+");
    private static final Pattern SPACE_RE = Pattern.compile("\\s+");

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
        return SPACE_RE.matcher(noPunct).replaceAll(" ").trim();
    }

    public EcoAnalysisResponse analyze(String title, String description) {
        String combined = (title == null ? "" : title) + " " + (description == null ? "" : description);
        String normalized = normalizeText(combined);

        if (onnxAvailable && classifierSession != null && regressorSession != null) {
            try {
                return analyzeWithOnnx(normalized);
            } catch (Exception e) {
                log.warn("ONNX inference failed, switching to fallback heuristic: {}", e.getMessage());
            }
        }
        return analyzeFallback(normalized);
    }

    private EcoAnalysisResponse analyzeWithOnnx(String normalized) throws OrtException {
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

        double calibratedCo2 = calibrateCo2(predictedClass, rawCo2);
        return buildResponse(predictedClass, calibratedCo2, round2(confidence), "ONNX_ML");
    }

    public EcoAnalysisResponse analyzeFallback(String normalized) {
        String text = normalizeText(normalized);
        String impactClass;
        double co2Kg;

        if (containsAny(text, "уголь", "кара кече", "шабыркуль", "шин", "резина", "генератор",
                "бензин", "дизел", "двигат", "двс", "цемент", "кирпич", "битум", "авто")) {
            impactClass = "HIGH_IMPACT";
            co2Kg = containsAny(text, "уголь", "кара кече", "шабыркуль") ? 280.0 : 145.0;
        } else if (containsAny(text, "б у", "бу", "ноутбук", "thinkpad", "велосипед", "самокат",
                "электросамокат", "айфон", "смартфон", "деревян", "сажен", "можжевельник", "карагач",
                "солнеч", "многораз", "семена")) {
            impactClass = "ECO_FRIENDLY";
            co2Kg = -28.0;
        } else {
            impactClass = "NEUTRAL";
            co2Kg = 14.5;
        }

        return buildResponse(impactClass, co2Kg, 0.78, "FALLBACK_HEURISTIC");
    }

    private EcoAnalysisResponse buildResponse(String impactClass, double co2Kg, double confidence, String source) {
        double roundedCo2 = Math.round(co2Kg * 10.0) / 10.0;
        int equivalentTrees = Math.max(1, (int) Math.round(Math.abs(roundedCo2) / 21.0));

        return switch (impactClass) {
            case "HIGH_IMPACT" -> new EcoAnalysisResponse(
                    "HIGH_IMPACT",
                    "Высокий углеродный след",
                    roundedCo2,
                    45,
                    String.format(Locale.ROOT,
                            "Покупка создаёт около %.1f кг CO₂-эквивалента и усиливает нагрузку на воздух Бишкека. Чтобы компенсировать этот след (~%d саженцев), H2B начислил 45 зелёных баллов на бесплатные семена.",
                            roundedCo2, equivalentTrees),
                    equivalentTrees,
                    confidence,
                    source
            );
            case "ECO_FRIENDLY" -> new EcoAnalysisResponse(
                    "ECO_FRIENDLY",
                    "Эко-покупка (снижение CO₂)",
                    roundedCo2,
                    140,
                    String.format(Locale.ROOT,
                            "Осознанный выбор! Покупка б/у товара или эко-транспорта предотвращает ~%.1f кг выбросов CO₂ (как работа %d деревьев). Вы получаете повышенный бонус — 140 зелёных баллов и приоритет на саженцы!",
                            Math.abs(roundedCo2), equivalentTrees),
                    equivalentTrees,
                    confidence,
                    source
            );
            default -> new EcoAnalysisResponse(
                    "NEUTRAL",
                    "Нейтральное воздействие",
                    roundedCo2,
                    25,
                    String.format(Locale.ROOT,
                            "Умеренный углеродный след (~%.1f кг CO₂). Даже небольшую покупку можно сделать полезной для города — заберите 25 зелёных баллов и озелените свой двор в Бишкеке.",
                            roundedCo2),
                    equivalentTrees,
                    confidence,
                    source
            );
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
