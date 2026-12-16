import json
import re
from pathlib import Path

import numpy as np
import onnxruntime as ort
import pandas as pd
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import StringTensorType
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import accuracy_score, classification_report, f1_score, mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

PUNCT_RE = re.compile(r"[.,!?;:()\"'«»/\\-]+")
SPACE_RE = re.compile(r"\s+")
NEGATION_RE = re.compile(
    r"\b(без|не)\s+(угля|уголь|бензина|бензин|дизеля|дизель|пластика|пакетов|пакета|выхлопов|дыма|смога)\b"
)


def normalize_text(text: str) -> str:
    """Identical pre-normalization used both during training and Java ONNX inference."""
    cleaned = PUNCT_RE.sub(" ", str(text).lower())
    cleaned = SPACE_RE.sub(" ", cleaned).strip()
    return NEGATION_RE.sub(r"\1_\2", cleaned)


def main():
    root_dir = Path(__file__).resolve().parent
    dataset_path = root_dir / "dataset.csv"
    metrics_path = root_dir / "metrics.json"
    models_dir = root_dir.parent / "backend" / "src" / "main" / "resources" / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(dataset_path)
    df["raw_text"] = df["title"].fillna("") + " " + df["description"].fillna("")
    df["text"] = df["raw_text"].apply(normalize_text)

    X = df["text"]
    y_class = df["impact_class"]
    y_co2 = df["co2_kg"].astype(float)

    X_train, X_test, y_cls_train, y_cls_test, y_co2_train, y_co2_test = train_test_split(
        X,
        y_class,
        y_co2,
        test_size=0.20,
        random_state=42,
        stratify=y_class,
    )

    clf_pipeline = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    max_features=1800,
                    ngram_range=(1, 2),
                    lowercase=False,
                    token_pattern=r"[^ ]+",
                ),
            ),
            (
                "clf",
                LogisticRegression(
                    max_iter=1000,
                    C=2.0,
                    random_state=42,
                ),
            ),
        ]
    )

    reg_pipeline = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    max_features=1800,
                    ngram_range=(1, 2),
                    lowercase=False,
                    token_pattern=r"[^ ]+",
                ),
            ),
            (
                "reg",
                Ridge(
                    alpha=0.15,
                    random_state=42,
                ),
            ),
        ]
    )

    clf_pipeline.fit(X_train, y_cls_train)
    reg_pipeline.fit(X_train, y_co2_train)

    y_cls_pred = clf_pipeline.predict(X_test)
    y_co2_pred = reg_pipeline.predict(X_test)

    acc = float(accuracy_score(y_cls_test, y_cls_pred))
    f1_weighted = float(f1_score(y_cls_test, y_cls_pred, average="weighted"))
    mae = float(mean_absolute_error(y_co2_test, y_co2_pred))

    print("=" * 60)
    print("H2B ML Evaluation Metrics (20% stratified holdout, n =", len(X_test), ")")
    print("=" * 60)
    print(f"Classifier Accuracy   : {acc:.4f}")
    print(f"Classifier F1-weighted: {f1_weighted:.4f}")
    print(f"Regressor MAE (kg CO2): {mae:.4f}")
    print("-" * 60)
    print(classification_report(y_cls_test, y_cls_pred, digits=4))

    metrics_payload = {
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "classes": list(clf_pipeline.classes_),
        "accuracy": round(acc, 4),
        "f1_weighted": round(f1_weighted, 4),
        "mae_co2_kg": round(mae, 4),
        "classifier_model": "TfidfVectorizer(max_features=1800, ngram_range=(1,2)) + LogisticRegression",
        "regressor_model": "TfidfVectorizer(max_features=1800, ngram_range=(1,2)) + Ridge",
    }
    metrics_path.write_text(json.dumps(metrics_payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved metrics to {metrics_path}")

    initial_types = [("text_input", StringTensorType([None, 1]))]

    clf_onnx = convert_sklearn(
        clf_pipeline,
        initial_types=initial_types,
        options={
            TfidfVectorizer: {"separators": [" "]},
            LogisticRegression: {"zipmap": False},
        },
        target_opset=15,
    )
    clf_path = models_dir / "classifier.onnx"
    clf_path.write_bytes(clf_onnx.SerializeToString())

    reg_onnx = convert_sklearn(
        reg_pipeline,
        initial_types=initial_types,
        options={
            TfidfVectorizer: {"separators": [" "]},
        },
        target_opset=15,
    )
    reg_path = models_dir / "regressor.onnx"
    reg_path.write_bytes(reg_onnx.SerializeToString())

    print(f"Exported ONNX models:\n  - {clf_path}\n  - {reg_path}")

    # Verify ONNX Runtime parity on 3 Bishkek marketplace examples
    clf_sess = ort.InferenceSession(str(clf_path), providers=["CPUExecutionProvider"])
    reg_sess = ort.InferenceSession(str(reg_path), providers=["CPUExecutionProvider"])

    test_examples = [
        ("Уголь Кара-Кече 1 тонна", "Сухой отборный уголь с доставкой в ж/м Арча-Бешик"),
        ("Б/у ноутбук Lenovo ThinkPad", "В отличном состоянии, SSD 512 ГБ, экономия ресурсов"),
        ("Новый чехол для смартфона", "Силиконовый защитный чехол в упаковке, мкр. Джал"),
        ("Электрокотёл отопления дома", "Чистое электрическое отопление без угля и без бензина"),
        ("Корзина Азия Бирге+", "Фермерские продукты в эко-шоппер без пластиковых пакетов"),
    ]

    print("\nONNX Runtime vs scikit-learn parity verification:")
    for title, desc in test_examples:
        norm = normalize_text(f"{title} {desc}")
        sk_cls = clf_pipeline.predict([norm])[0]
        sk_prob = float(np.max(clf_pipeline.predict_proba([norm])[0]))
        sk_co2 = float(reg_pipeline.predict([norm])[0])

        ort_cls_out = clf_sess.run(None, {"text_input": np.array([[norm]], dtype=object)})
        ort_cls = str(ort_cls_out[0][0])
        ort_prob = float(np.max(ort_cls_out[1][0]))

        ort_reg_out = reg_sess.run(None, {"text_input": np.array([[norm]], dtype=object)})
        ort_co2 = float(np.asarray(ort_reg_out[0]).reshape(-1)[0])

        print(
            f"  [{title}] -> sklearn=({sk_cls}, p={sk_prob:.4f}, co2={sk_co2:.2f}) | "
            f"onnx=({ort_cls}, p={ort_prob:.4f}, co2={ort_co2:.2f})"
        )
        assert sk_cls == ort_cls, f"Class mismatch: {sk_cls} != {ort_cls}"
        assert abs(sk_co2 - ort_co2) < 1e-2, f"CO2 mismatch: {sk_co2} != {ort_co2}"

    print("\nAll ONNX parity assertions passed!")


if __name__ == "__main__":
    main()
