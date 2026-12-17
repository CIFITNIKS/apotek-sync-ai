"""
ApotekSync AI - Intent Classification Model Comparison

Dataset contract:
- text: Indonesian user question
- intent: one of six supported intent labels
- split: pre-assigned "train" or "test"
- sample_id: unique sample identifier

Evaluation protocol:
- Expected dataset: 300 samples, 6 classes, 40 train + 10 test per class.
- Only split=train is used for cross-validation and hyperparameter selection.
- split=test is held out for one final evaluation of each selected candidate.
- TF-IDF is fitted inside Pipeline, separately within each CV fold.
- Sentence Transformer is a fixed pretrained encoder; the classifier is cross-validated
  using train embeddings only. No test data is used to fit or select the model.
- Model selection uses train-only CV Macro F1, with latency as a tie-breaker.
"""

from __future__ import annotations

import hashlib
import json
import re
import time
from pathlib import Path
from typing import Any, Callable

import joblib
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC


BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "data" / "intent_dataset.csv"
ARTIFACT_DIR = BASE_DIR / "artifacts"

TEXT_COL = "text"
LABEL_COL = "intent"
SPLIT_COL = "split"
ID_COL = "sample_id"

EXPECTED_TOTAL = 300
EXPECTED_CLASSES = 6
EXPECTED_TRAIN_PER_CLASS = 40
EXPECTED_TEST_PER_CLASS = 10

EMBEDDING_MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
RANDOM_STATE = 42
CV_FOLDS = 5
LATENCY_REPEATS = 3


def normalize_text(value: Any) -> str:
    """Deterministic normalization; it learns no corpus-level statistics."""
    if pd.isna(value):
        return ""
    text = str(value).lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def directory_size_mb(path: Path) -> float:
    if path.is_file():
        total_bytes = path.stat().st_size
    else:
        total_bytes = sum(
            item.stat().st_size for item in path.rglob("*") if item.is_file()
        )
    return round(total_bytes / (1024 * 1024), 3)


def calculate_metrics(y_true: list[str], y_pred: list[str]) -> dict[str, float]:
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average="macro", zero_division=0
    )
    return {
        "Accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "Macro Precision": round(float(precision), 4),
        "Macro Recall": round(float(recall), 4),
        "Macro F1": round(float(f1), 4),
    }


def measure_latency_ms(
    predict_one: Callable[[str], str], texts: list[str]
) -> float:
    """Average single-query latency after warm-up, using the same held-out queries."""
    if not texts:
        return 0.0

    predict_one(texts[0])  # warm-up, excluded from timing
    per_query_times = []

    for _ in range(LATENCY_REPEATS):
        started = time.perf_counter()
        for text in texts:
            predict_one(text)
        elapsed = time.perf_counter() - started
        per_query_times.append((elapsed / len(texts)) * 1000)

    return round(float(np.mean(per_query_times)), 3)


def validate_dataset(raw: pd.DataFrame) -> pd.DataFrame:
    required = {TEXT_COL, LABEL_COL, SPLIT_COL, ID_COL}
    missing = required - set(raw.columns)
    if missing:
        raise ValueError(
            f"Kolom wajib tidak ditemukan: {sorted(missing)}. "
            f"Kolom tersedia: {list(raw.columns)}"
        )

    if raw[list(required)].isna().any().any():
        raise ValueError("Dataset memiliki nilai kosong pada kolom wajib.")

    frame = raw.copy()
    for column in (TEXT_COL, LABEL_COL, SPLIT_COL, ID_COL):
        frame[column] = frame[column].astype(str).str.strip()

    frame[SPLIT_COL] = frame[SPLIT_COL].str.lower()
    frame["normalized_text"] = frame[TEXT_COL].map(normalize_text)

    if (frame[TEXT_COL] == "").any() or (frame["normalized_text"] == "").any():
        raise ValueError("Dataset memiliki pertanyaan kosong setelah normalisasi.")

    invalid_splits = sorted(set(frame[SPLIT_COL]) - {"train", "test"})
    if invalid_splits:
        raise ValueError(f"Nilai split tidak valid: {invalid_splits}")

    if frame[ID_COL].duplicated().any():
        duplicates = frame.loc[frame[ID_COL].duplicated(), ID_COL].tolist()
        raise ValueError(f"sample_id tidak unik. Contoh: {duplicates[:5]}")

    if frame["normalized_text"].duplicated().any():
        duplicated = frame.loc[
            frame["normalized_text"].duplicated(keep=False),
            [ID_COL, TEXT_COL, SPLIT_COL],
        ]
        raise ValueError(
            "Terdapat pertanyaan duplikat setelah normalisasi. "
            "Periksa dan perbaiki dataset; script tidak menghapus baris otomatis.\n"
            f"{duplicated.head(10).to_string(index=False)}"
        )

    classes = sorted(frame[LABEL_COL].unique().tolist())
    if len(classes) != EXPECTED_CLASSES:
        raise ValueError(
            f"Expected {EXPECTED_CLASSES} kelas, ditemukan {len(classes)}: {classes}"
        )

    if len(frame) != EXPECTED_TOTAL:
        raise ValueError(
            f"Expected {EXPECTED_TOTAL} sampel, ditemukan {len(frame)}. "
            "Periksa dataset sebelum training."
        )

    counts = frame.groupby([LABEL_COL, SPLIT_COL]).size().unstack(fill_value=0)
    for split in ("train", "test"):
        if split not in counts.columns:
            raise ValueError(f"Split '{split}' tidak ditemukan.")

    if not (counts["train"] == EXPECTED_TRAIN_PER_CLASS).all():
        raise ValueError(
            "Distribusi train harus tepat 40 sampel per kelas.\n"
            f"{counts.to_string()}"
        )

    if not (counts["test"] == EXPECTED_TEST_PER_CLASS).all():
        raise ValueError(
            "Distribusi test harus tepat 10 sampel per kelas.\n"
            f"{counts.to_string()}"
        )

    train_texts = set(
        frame.loc[frame[SPLIT_COL] == "train", "normalized_text"]
    )
    test_texts = set(
        frame.loc[frame[SPLIT_COL] == "test", "normalized_text"]
    )
    overlap = train_texts.intersection(test_texts)
    if overlap:
        raise ValueError(
            "Data leakage: teks yang sama ditemukan pada train dan test. "
            f"Contoh: {sorted(overlap)[:5]}"
        )

    return frame.reset_index(drop=True)


def save_json(path: Path, content: Any) -> None:
    with path.open("w", encoding="utf-8") as file:
        json.dump(content, file, indent=2, ensure_ascii=False)


def main() -> None:
    if not DATASET_PATH.is_file():
        raise FileNotFoundError(
            f"Dataset tidak ditemukan: {DATASET_PATH}\n"
            "Pastikan CSV berada di experiments/intent_classification/data/."
        )

    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)

    print(f"[INFO] Dataset: {DATASET_PATH}")
    raw_df = pd.read_csv(DATASET_PATH)
    df = validate_dataset(raw_df)

    train_df = df[df[SPLIT_COL] == "train"].copy()
    test_df = df[df[SPLIT_COL] == "test"].copy()

    X_train = train_df["normalized_text"].tolist()
    y_train = train_df[LABEL_COL].tolist()
    X_test = test_df["normalized_text"].tolist()
    y_test = test_df[LABEL_COL].tolist()
    labels = sorted(df[LABEL_COL].unique().tolist())

    print("\n=== VALIDASI DATASET ===")
    print(pd.crosstab(df[LABEL_COL], df[SPLIT_COL]))
    print(f"\nTotal sampel : {len(df)}")
    print(f"Train        : {len(train_df)}")
    print(f"Test         : {len(test_df)}")
    print(f"Jumlah kelas : {len(labels)}")
    print("Duplikasi    : 0")
    print("Train-test overlap: 0")
    print(f"CV           : Stratified {CV_FOLDS}-Fold (train saja)")

    cv_strategy = StratifiedKFold(
        n_splits=CV_FOLDS, shuffle=True, random_state=RANDOM_STATE
    )

    results: list[dict[str, Any]] = []
    predictions: dict[str, list[str]] = {}
    model_files: dict[str, str] = {}

    # MODEL 1 — TF-IDF + Logistic Regression.
    print("\n>>> Model 1: TF-IDF + Logistic Regression")
    pipeline_lr = Pipeline(
        [
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            (
                "classifier",
                LogisticRegression(
                    max_iter=2000,
                    class_weight="balanced",
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    grid_lr = GridSearchCV(
        pipeline_lr,
        {
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "classifier__C": [0.5, 1.0, 2.0, 5.0],
        },
        scoring="f1_macro",
        cv=cv_strategy,
        n_jobs=-1,
        refit=True,
    )
    grid_lr.fit(X_train, y_train)
    best_lr = grid_lr.best_estimator_
    pred_lr = best_lr.predict(X_test).tolist()

    lr_path = ARTIFACT_DIR / "model_1_tfidf_logreg.joblib"
    joblib.dump(best_lr, lr_path)
    lr_latency = measure_latency_ms(lambda text: best_lr.predict([text])[0], X_test)
    lr_name = "TF-IDF + Logistic Regression"
    results.append(
        {
            "Model": lr_name,
            "Best Params": json.dumps(grid_lr.best_params_, ensure_ascii=False),
            **calculate_metrics(y_test, pred_lr),
            "CV Macro F1": round(float(grid_lr.best_score_), 4),
            "Latency (ms/query)": lr_latency,
            "Model Size (MB)": directory_size_mb(lr_path),
        }
    )
    predictions[lr_name] = pred_lr
    model_files[lr_name] = lr_path.name

    # MODEL 2 — TF-IDF + Linear SVM.
    # Grid search and calibration both use training data only.
    print("\n>>> Model 2: TF-IDF + Linear SVM")
    pipeline_svm_search = Pipeline(
        [
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            (
                "classifier",
                LinearSVC(
                    class_weight="balanced",
                    dual="auto",
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    grid_svm = GridSearchCV(
        pipeline_svm_search,
        {
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "classifier__C": [0.1, 0.5, 1.0, 2.0],
        },
        scoring="f1_macro",
        cv=cv_strategy,
        n_jobs=-1,
        refit=True,
    )
    grid_svm.fit(X_train, y_train)

    best_ngram = grid_svm.best_params_["tfidf__ngram_range"]
    best_c = grid_svm.best_params_["classifier__C"]
    calibrated_svm = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=best_ngram,
                    sublinear_tf=True,
                ),
            ),
            (
                "classifier",
                CalibratedClassifierCV(
                    estimator=LinearSVC(
                        C=best_c,
                        class_weight="balanced",
                        dual="auto",
                        random_state=RANDOM_STATE,
                    ),
                    cv=CV_FOLDS,
                    method="sigmoid",
                ),
            ),
        ]
    )
    calibrated_svm.fit(X_train, y_train)
    pred_svm = calibrated_svm.predict(X_test).tolist()

    svm_path = ARTIFACT_DIR / "model_2_tfidf_svm_calibrated.joblib"
    joblib.dump(calibrated_svm, svm_path)
    svm_latency = measure_latency_ms(
        lambda text: calibrated_svm.predict([text])[0], X_test
    )
    svm_name = "TF-IDF + Linear SVM (calibrated)"
    results.append(
        {
            "Model": svm_name,
            "Best Params": json.dumps(grid_svm.best_params_, ensure_ascii=False),
            **calculate_metrics(y_test, pred_svm),
            "CV Macro F1": round(float(grid_svm.best_score_), 4),
            "Latency (ms/query)": svm_latency,
            "Model Size (MB)": directory_size_mb(svm_path),
        }
    )
    predictions[svm_name] = pred_svm
    model_files[svm_name] = svm_path.name

    # MODEL 3 — fixed pretrained multilingual encoder + Logistic Regression.
    # The encoder is not fine-tuned on train or test. Only the classifier is trained.
    print(f"\n>>> Model 3: {EMBEDDING_MODEL_NAME} + Logistic Regression")
    print("[INFO] First run may download the pretrained encoder.")
    embedder = SentenceTransformer(EMBEDDING_MODEL_NAME)

    X_train_embeddings = embedder.encode(
        X_train,
        batch_size=32,
        show_progress_bar=True,
        normalize_embeddings=True,
    )

    grid_st = GridSearchCV(
        LogisticRegression(
            max_iter=2000,
            class_weight="balanced",
            random_state=RANDOM_STATE,
        ),
        {"C": [0.5, 1.0, 2.0, 5.0]},
        scoring="f1_macro",
        cv=cv_strategy,
        n_jobs=-1,
        refit=True,
    )
    grid_st.fit(X_train_embeddings, y_train)
    best_st_classifier = grid_st.best_estimator_

    encoder_dir = ARTIFACT_DIR / "model_3_sentence_transformer_encoder"
    embedder.save(str(encoder_dir))
    classifier_path = ARTIFACT_DIR / "model_3_sentence_transformer_logreg.joblib"
    joblib.dump(best_st_classifier, classifier_path)

    X_test_embeddings = embedder.encode(
        X_test,
        batch_size=32,
        show_progress_bar=True,
        normalize_embeddings=True,
    )
    pred_st = best_st_classifier.predict(X_test_embeddings).tolist()

    def predict_st_one(text: str) -> str:
        embedding = embedder.encode(
            [text],
            show_progress_bar=False,
            normalize_embeddings=True,
        )
        return str(best_st_classifier.predict(embedding)[0])

    st_latency = measure_latency_ms(predict_st_one, X_test)
    st_size = directory_size_mb(encoder_dir) + directory_size_mb(classifier_path)
    st_name = "Multilingual Sentence Transformer + Logistic Regression"
    results.append(
        {
            "Model": st_name,
            "Best Params": json.dumps(grid_st.best_params_, ensure_ascii=False),
            **calculate_metrics(y_test, pred_st),
            "CV Macro F1": round(float(grid_st.best_score_), 4),
            "Latency (ms/query)": st_latency,
            "Model Size (MB)": round(st_size, 3),
        }
    )
    predictions[st_name] = pred_st
    model_files[st_name] = f"{encoder_dir.name}/ + {classifier_path.name}"

    # Selection is based on training-only CV Macro F1, never on test metrics.
    results_df = pd.DataFrame(results).sort_values(
        ["CV Macro F1", "Latency (ms/query)"],
        ascending=[False, True],
    ).reset_index(drop=True)

    results_path = ARTIFACT_DIR / "comparison_results.csv"
    results_df.to_csv(results_path, index=False, encoding="utf-8-sig")

    selected_model = str(results_df.iloc[0]["Model"])
    selected_predictions = predictions[selected_model]

    report = classification_report(
        y_test,
        selected_predictions,
        labels=labels,
        output_dict=True,
        zero_division=0,
    )
    save_json(ARTIFACT_DIR / "selected_model_classification_report.json", report)

    matrix = confusion_matrix(y_test, selected_predictions, labels=labels)
    matrix_df = pd.DataFrame(
        matrix,
        index=[f"actual_{label}" for label in labels],
        columns=[f"predicted_{label}" for label in labels],
    )
    matrix_df.to_csv(
        ARTIFACT_DIR / "selected_model_confusion_matrix.csv",
        encoding="utf-8-sig",
    )

    dataset_hash = hashlib.sha256(DATASET_PATH.read_bytes()).hexdigest()
    metadata = {
        "dataset_file": str(DATASET_PATH.relative_to(BASE_DIR)),
        "dataset_sha256": dataset_hash,
        "total_samples": len(df),
        "train_samples": len(train_df),
        "test_samples": len(test_df),
        "class_count": len(labels),
        "labels": labels,
        "class_distribution": {
            label: {
                "train": int((train_df[LABEL_COL] == label).sum()),
                "test": int((test_df[LABEL_COL] == label).sum()),
            }
            for label in labels
        },
        "split_policy": "Pre-assigned CSV split; no random repartition.",
        "leakage_checks": {
            "sample_id_unique": True,
            "normalized_text_unique": True,
            "train_test_text_overlap": 0,
            "tfidf_fit_within_pipeline": True,
            "cross_validation_uses_train_only": True,
            "test_used_for_model_selection": False,
        },
        "random_state": RANDOM_STATE,
        "cross_validation": f"StratifiedKFold(n_splits={CV_FOLDS}, shuffle=True)",
        "selection_basis": "Highest train-only CV Macro F1; latency is tie-breaker.",
        "selected_model": selected_model,
        "selected_model_files": model_files[selected_model],
        "models": results,
        "limitations": [
            "Dataset is manually authored, not real customer conversation data.",
            "The benchmark contains only six supported intent classes.",
            "The pretrained Sentence Transformer is not fine-tuned on this dataset.",
            "External validation on independently collected questions is still needed.",
        ],
    }
    save_json(ARTIFACT_DIR / "model_metadata.json", metadata)

    print("\n=== MODEL COMPARISON ===")
    print(results_df.to_string(index=False))
    print("\n=== SELECTED MODEL CONFUSION MATRIX ===")
    print(matrix_df)
    print(f"\n[COMPLETE] Artifacts saved to: {ARTIFACT_DIR}")
    print(f"[SELECTED] Based on train-only CV Macro F1: {selected_model}")
    print("[INFO] Test metrics are final held-out evaluation, not model-selection criteria.")


if __name__ == "__main__":
    main()
