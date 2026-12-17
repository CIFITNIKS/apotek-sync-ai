
"""
ApotekSync AI - Comparative Intent Classifier Evaluation

Compares:
1. Keyword Baseline
2. TF-IDF + Logistic Regression
3. TF-IDF + Calibrated Linear SVM
4. Multilingual Sentence Transformer + Logistic Regression

Important:
- Does not train or tune any model.
- Does not modify the dataset.
- Uses the existing fixed test split.
- Loads previously saved model artifacts.
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path
from typing import Callable

import joblib
import numpy as np
import pandas as pd

from sentence_transformers import SentenceTransformer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)

# ------------------------------------------------------------
# PATH CONFIGURATION
# ------------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parents[1]

sys.path.insert(0, str(PROJECT_ROOT))

from app.services.intent_classifier import classify_intent_keyword

DATASET_PATH = BASE_DIR / "data" / "intent_dataset.csv"
ARTIFACT_DIR = BASE_DIR / "artifacts"
OUTPUT_DIR = ARTIFACT_DIR / "comparative_evaluation"

LR_PATH = ARTIFACT_DIR / "model_1_tfidf_logreg.joblib"
SVM_PATH = ARTIFACT_DIR / "model_2_tfidf_svm_calibrated.joblib"

ST_ENCODER_PATH = ARTIFACT_DIR / "model_3_sentence_transformer_encoder"
ST_CLASSIFIER_PATH = (
    ARTIFACT_DIR / "model_3_sentence_transformer_logreg.joblib"
)

TEXT_COL = "text"
LABEL_COL = "intent"
SPLIT_COL = "split"

EXPECTED_TEST_SIZE = 60
LATENCY_REPEATS = 3


# ------------------------------------------------------------
# HELPER FUNCTIONS
# ------------------------------------------------------------

def normalize_for_ml(text: str) -> str:
    """Match the normalization used during model training."""
    import re

    text = str(text).lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def directory_size_mb(path: Path) -> float:
    if path.is_file():
        total_bytes = path.stat().st_size
    else:
        total_bytes = sum(
            item.stat().st_size
            for item in path.rglob("*")
            if item.is_file()
        )

    return round(total_bytes / (1024 * 1024), 3)


def calculate_metrics(
    y_true: list[str],
    y_pred: list[str],
) -> dict:

    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true,
        y_pred,
        average="macro",
        zero_division=0,
    )

    return {
        "Accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "Macro Precision": round(float(precision), 4),
        "Macro Recall": round(float(recall), 4),
        "Macro F1": round(float(f1), 4),
    }


def measure_latency_ms(
    predict_one: Callable[[str], str],
    texts: list[str],
) -> float:

    if not texts:
        return 0.0

    # Warm-up, excluded from measurement.
    predict_one(texts[0])

    measurements = []

    for _ in range(LATENCY_REPEATS):
        started = time.perf_counter()

        for text in texts:
            predict_one(text)

        elapsed = time.perf_counter() - started

        measurements.append(
            elapsed / len(texts) * 1000
        )

    return round(float(np.mean(measurements)), 3)


def save_confusion_matrix(
    name: str,
    y_true: list[str],
    y_pred: list[str],
    labels: list[str],
) -> None:

    matrix = confusion_matrix(
        y_true,
        y_pred,
        labels=labels,
    )

    matrix_df = pd.DataFrame(
        matrix,
        index=[f"actual_{label}" for label in labels],
        columns=[f"predicted_{label}" for label in labels],
    )

    matrix_df.to_csv(
        OUTPUT_DIR / f"{name}_confusion_matrix.csv",
        encoding="utf-8-sig",
    )


# ------------------------------------------------------------
# MAIN EVALUATION
# ------------------------------------------------------------

def main() -> None:

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # Validate required files.
    required_paths = [
        DATASET_PATH,
        LR_PATH,
        SVM_PATH,
        ST_ENCODER_PATH,
        ST_CLASSIFIER_PATH,
    ]

    for path in required_paths:
        if not path.exists():
            raise FileNotFoundError(
                f"Required file/artifact not found: {path}"
            )

    print("[INFO] Loading existing dataset...")

    df = pd.read_csv(DATASET_PATH)

    required_columns = {
        TEXT_COL,
        LABEL_COL,
        SPLIT_COL,
    }

    if not required_columns.issubset(df.columns):
        raise ValueError("Required dataset columns are missing.")

    test_df = df[
        df[SPLIT_COL].astype(str).str.lower() == "test"
    ].copy()

    if len(test_df) != EXPECTED_TEST_SIZE:
        raise ValueError(
            f"Expected {EXPECTED_TEST_SIZE} test samples, "
            f"found {len(test_df)}."
        )

    if test_df[[TEXT_COL, LABEL_COL]].isna().any().any():
        raise ValueError("Test data contains empty values.")

    raw_texts = test_df[TEXT_COL].astype(str).tolist()

    ml_texts = [
        normalize_for_ml(text)
        for text in raw_texts
    ]

    y_true = test_df[LABEL_COL].astype(str).tolist()
    labels = sorted(df[LABEL_COL].astype(str).unique().tolist())

    print(f"[INFO] Test samples: {len(raw_texts)}")
    print(f"[INFO] Number of classes: {len(labels)}")
    print("[INFO] No training or hyperparameter tuning will be performed.")

    # --------------------------------------------------------
    # LOAD EXISTING ML ARTIFACTS
    # --------------------------------------------------------

    print("\n[INFO] Loading saved ML models...")

    lr_model = joblib.load(LR_PATH)
    svm_model = joblib.load(SVM_PATH)

    embedder = SentenceTransformer(
        str(ST_ENCODER_PATH)
    )

    st_classifier = joblib.load(ST_CLASSIFIER_PATH)

    print("[INFO] All saved models loaded successfully.")

    # --------------------------------------------------------
    # DEFINE PREDICTION FUNCTIONS
    # --------------------------------------------------------

    def predict_keyword(text: str) -> str:
        result = classify_intent_keyword(text)
        return str(result["intent"])

    def predict_lr(text: str) -> str:
        normalized = normalize_for_ml(text)
        return str(lr_model.predict([normalized])[0])

    def predict_svm(text: str) -> str:
        normalized = normalize_for_ml(text)
        return str(svm_model.predict([normalized])[0])

    def predict_st(text: str) -> str:
        normalized = normalize_for_ml(text)

        embedding = embedder.encode(
            [normalized],
            show_progress_bar=False,
            normalize_embeddings=True,
        )

        return str(st_classifier.predict(embedding)[0])

    # --------------------------------------------------------
    # EVALUATE ALL FOUR APPROACHES
    # --------------------------------------------------------

    approaches = [
        {
            "name": "Keyword Baseline",
            "predict": predict_keyword,
            "size": None,
        },
        {
            "name": "TF-IDF + Logistic Regression",
            "predict": predict_lr,
            "size": directory_size_mb(LR_PATH),
        },
        {
            "name": "TF-IDF + Calibrated Linear SVM",
            "predict": predict_svm,
            "size": directory_size_mb(SVM_PATH),
        },
        {
            "name": "Multilingual Sentence Transformer + Logistic Regression",
            "predict": predict_st,
            "size": (
                directory_size_mb(ST_ENCODER_PATH)
                + directory_size_mb(ST_CLASSIFIER_PATH)
            ),
        },
    ]

    results = []
    predictions = {}

    for approach in approaches:

        name = approach["name"]
        predict = approach["predict"]

        print(f"\n[INFO] Evaluating: {name}")

        y_pred = [
            predict(text)
            for text in raw_texts
        ]

        latency = measure_latency_ms(
            predict,
            raw_texts,
        )

        metrics = calculate_metrics(
            y_true,
            y_pred,
        )

        result = {
            "Model": name,
            **metrics,
            "Latency (ms/query)": latency,
            "Model Size (MB)": approach["size"],
        }

        results.append(result)
        predictions[name] = y_pred

        safe_name = (
            name.lower()
            .replace(" + ", "_")
            .replace(" ", "_")
        )

        save_confusion_matrix(
            safe_name,
            y_true,
            y_pred,
            labels,
        )

        report = classification_report(
            y_true,
            y_pred,
            labels=labels,
            output_dict=True,
            zero_division=0,
        )

        with (
            OUTPUT_DIR / f"{safe_name}_classification_report.json"
        ).open("w", encoding="utf-8") as file:
            json.dump(
                report,
                file,
                indent=2,
                ensure_ascii=False,
            )

        print(f"[RESULT] Macro F1: {metrics['Macro F1']}")
        print(f"[RESULT] Latency: {latency} ms/query")

    # --------------------------------------------------------
    # SAVE COMPARISON RESULTS
    # --------------------------------------------------------

    results_df = pd.DataFrame(results)

    results_path = OUTPUT_DIR / "comparison_results.csv"

    results_df.to_csv(
        results_path,
        index=False,
        encoding="utf-8-sig",
    )

    # Save all predictions for auditability.
    prediction_df = test_df[
        [TEXT_COL, LABEL_COL]
    ].copy()

    for name, values in predictions.items():
        prediction_df[name] = values

    prediction_df.to_csv(
        OUTPUT_DIR / "test_predictions.csv",
        index=False,
        encoding="utf-8-sig",
    )

    # Record dataset fingerprint and evaluation protocol.
    import hashlib

    metadata = {
        "dataset_sha256": hashlib.sha256(
            DATASET_PATH.read_bytes()
        ).hexdigest(),
        "test_samples": len(test_df),
        "classes": labels,
        "models_retrained": False,
        "hyperparameter_tuning_performed": False,
        "dataset_modified": False,
        "evaluation_split": "Pre-assigned test split",
        "latency_repeats": LATENCY_REPEATS,
        "keyword_model_size": (
            "Not applicable: rule-based implementation, "
            "not a separately serialized model."
        ),
        "note": (
            "The fixed test set had already been used in the "
            "previous model evaluation. This comparison is "
            "additional diagnostic evaluation, not an independent "
            "new holdout evaluation."
        ),
    }

    with (
        OUTPUT_DIR / "evaluation_metadata.json"
    ).open("w", encoding="utf-8") as file:
        json.dump(
            metadata,
            file,
            indent=2,
            ensure_ascii=False,
        )

    print("\n========== COMPARISON RESULTS ==========")
    print(results_df.to_string(index=False))

    print("\n[COMPLETE] Evaluation finished.")
    print(f"[OUTPUT] {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
