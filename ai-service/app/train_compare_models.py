import os
import re
import sys
import json
import time
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix,
)
from sentence_transformers import SentenceTransformer

# ==============================================================================
# KONFIGURASI UTAMA (ISI SAAT DATA DARI TIM DS SUDAH TERSEDIA)
# ==============================================================================
# TODO: Isi path file CSV dari tim DS di sini (contoh: "data/intent_dataset.csv")
CSV_PATH = ""

# Sesuaikan nama kolom dengan file CSV yang diberikan tim DS nanti
TEXT_COL = "text"
LABEL_COL = "intent"

EMBEDDING_MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
ARTIFACT_DIR = "artifacts"
RANDOM_STATE = 42
TEST_SIZE = 0.2


# ==============================================================================
# FUNGSI BANTUAN (PREPROCESSING & FORMAT TABEL MARKDOWN)
# ==============================================================================
def clean_text(text: str) -> str:
    """Membersihkan teks tanpa menghapus angka dosis obat atau persentase."""
    if pd.isna(text):
        return ""
    text = str(text).lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def format_markdown_table(df: pd.DataFrame) -> str:
    """Membuat tabel Markdown rapi tanpa perlu install library tambahan."""
    headers = list(df.columns)
    lines = [
        "| " + " | ".join(str(h) for h in headers) + " |",
        "| " + " | ".join("---" for _ in headers) + " |",
    ]
    for _, row in df.iterrows():
        lines.append("| " + " | ".join(str(row[h]) for h in headers) + " |")
    return "\n".join(lines)


def get_file_size_mb(filepath: str) -> float:
    """Menghitung ukuran file model tersimpan dalam satuan MB."""
    return round(os.path.getsize(filepath) / (1024 * 1024), 3)


# ==============================================================================
# ALUR UTAMA EKSPERIMEN
# ==============================================================================
def main():
    # --------------------------------------------------------------------------
    # 1. LOAD DATA CSV (MASIH DIKOSONGKAN / DIKOMENTARI MENUNGGU TIM DS)
    # --------------------------------------------------------------------------
    if not CSV_PATH:
        print(
            "[INFO] CSV_PATH masih kosong.\n"
            "Jika data dari tim DS sudah siap:\n"
            "1. Isi variabel CSV_PATH (contoh: CSV_PATH = 'data/intent_dataset.csv')\n"
            "2. Hapus tanda '#' pada baris 'df = pd.read_csv(CSV_PATH)' di bawah ini.\n"
            "3. Jalankan ulang script ini."
        )
        sys.exit(0)

    # Hapus tanda '#' pada baris di bawah ini setelah CSV_PATH diisi:
    # df = pd.read_csv(CSV_PATH)

    # Guard tambahan jika baris pd.read_csv di atas belum di-uncomment
    if "df" not in locals():
        print("[ERROR] Baris 'df = pd.read_csv(CSV_PATH)' masih dikomentari.")
        sys.exit(1)

    # Validasi kolom wajib
    for col in (TEXT_COL, LABEL_COL):
        if col not in df.columns:
            raise ValueError(
                f"Kolom '{col}' tidak ditemukan di CSV. Kolom tersedia: {list(df.columns)}"
            )

    # --------------------------------------------------------------------------
    # 2. PREPROCESSING & PEMERIKSAAN KESEIMBANGAN KELAS (CLASS IMBALANCE)
    # --------------------------------------------------------------------------
    df = df.dropna(subset=[TEXT_COL, LABEL_COL]).copy()
    df[LABEL_COL] = df[LABEL_COL].astype(str).str.strip()
    df["clean_text"] = df[TEXT_COL].apply(clean_text)
    df = df[df["clean_text"] != ""].drop_duplicates(
        subset=["clean_text", LABEL_COL]
    ).reset_index(drop=True)

    print("=== 1. DISTRIBUSI KELAS DATASET ===")
    class_counts = df[LABEL_COL].value_counts()
    class_pct = (df[LABEL_COL].value_counts(normalize=True) * 100).round(2)
    dist_df = pd.DataFrame({"Jumlah": class_counts, "Persentase (%)": class_pct})
    print(dist_df)

    if len(class_counts) < 2:
        raise ValueError("Minimal dibutuhkan 2 kelas intent berbeda untuk pelatihan.")
    if class_counts.min() < 4:
        raise ValueError(
            f"Kelas '{class_counts.idxmin()}' hanya memiliki {class_counts.min()} sampel. "
            "Minimal dibutuhkan 4 sampel per kelas agar Stratified Split dan CV berjalan aman."
        )

    imbalance_ratio = class_counts.max() / class_counts.min()
    print(f"\nRasio ketidakseimbangan (max/min): {imbalance_ratio:.2f}x")
    if imbalance_ratio > 1.5:
        print(
            "[PENANGANAN] Data terdeteksi tidak seimbang -> Menggunakan "
            "class_weight='balanced' pada seluruh classifier & evaluasi Macro F1-Score.\n"
        )
    else:
        print("[INFO] Distribusi kelas relatif seimbang.\n")

    # --------------------------------------------------------------------------
    # 3. STRATIFIED TRAIN-TEST SPLIT (MENCEGAH DATA LEAKAGE)
    # --------------------------------------------------------------------------
    X_train, X_test, y_train, y_test = train_test_split(
        df["clean_text"],
        df[LABEL_COL],
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=df[LABEL_COL],
    )
    print(f"Total data bersih : {len(df)}")
    print(f"Data latih (train): {len(X_train)}")
    print(f"Data uji (test)   : {len(X_test)}\n")

    # Tentukan jumlah fold CV secara aman mengikuti kelas terkecil di data train
    min_train_samples = int(y_train.value_counts().min())
    cv_folds = max(2, min(5, min_train_samples))
    cv_strategy = StratifiedKFold(
        n_splits=cv_folds, shuffle=True, random_state=RANDOM_STATE
    )

    os.makedirs(ARTIFACT_DIR, exist_ok=True)
    results = []
    trained_artifacts = {}

    # --------------------------------------------------------------------------
    # MODEL 1: TF-IDF + LOGISTIC REGRESSION (BASELINE & HYPERPARAMETER TUNING)
    # --------------------------------------------------------------------------
    print(">>> Melatih Model 1: TF-IDF + Logistic Regression...")
    pipe_lr = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
        ("clf", LogisticRegression(
            max_iter=1000, class_weight="balanced", random_state=RANDOM_STATE
        )),
    ])
    grid_lr = GridSearchCV(
        estimator=pipe_lr,
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__C": [0.5, 1.0, 2.0, 5.0],
        },
        cv=cv_strategy,
        scoring="f1_macro",
        n_jobs=-1,
    )
    grid_lr.fit(X_train, y_train)
    best_lr = grid_lr.best_estimator_

    start = time.perf_counter()
    y_pred_lr = best_lr.predict(X_test)
    latency_lr = ((time.perf_counter() - start) / len(X_test)) * 1000

    tmp_lr_path = os.path.join(ARTIFACT_DIR, "model_1_tfidf_logreg.joblib")
    joblib.dump(best_lr, tmp_lr_path)
    size_lr = get_file_size_mb(tmp_lr_path)

    acc_lr = accuracy_score(y_test, y_pred_lr)
    prec_lr, rec_lr, f1_lr, _ = precision_recall_fscore_support(
        y_test, y_pred_lr, average="macro", zero_division=0
    )

    results.append({
        "Model": "TF-IDF + Logistic Regression",
        "Best Params": str(grid_lr.best_params_),
        "Accuracy": round(acc_lr, 4),
        "Macro Precision": round(prec_lr, 4),
        "Macro Recall": round(rec_lr, 4),
        "Macro F1": round(f1_lr, 4),
        "Latency (ms/query)": round(latency_lr, 3),
        "Model Size (MB)": f"{size_lr} MB",
    })
    trained_artifacts["TF-IDF + Logistic Regression"] = {
        "model_type": "sklearn_pipeline",
        "model_file": "model_1_tfidf_logreg.joblib",
        "y_pred": y_pred_lr,
        "best_params": grid_lr.best_params_,
    }

    # --------------------------------------------------------------------------
    # MODEL 2: TF-IDF + LINEAR SVM (TUNED + CALIBRATED UNTUK CONFIDENCE SCORE)
    # --------------------------------------------------------------------------
    print(">>> Melatih Model 2: TF-IDF + Linear SVM...")
    pipe_svm_search = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
        ("clf", LinearSVC(
            class_weight="balanced", dual="auto", random_state=RANDOM_STATE
        )),
    ])
    grid_svm = GridSearchCV(
        estimator=pipe_svm_search,
        param_grid={
            "tfidf__ngram_range": [(1, 1), (1, 2)],
            "clf__C": [0.1, 0.5, 1.0, 2.0],
        },
        cv=cv_strategy,
        scoring="f1_macro",
        n_jobs=-1,
    )
    grid_svm.fit(X_train, y_train)
    best_svm_ngram = grid_svm.best_params_["tfidf__ngram_range"]
    best_svm_c = grid_svm.best_params_["clf__C"]

    # Bungkus LinearSVC dengan CalibratedClassifierCV agar mendukung predict_proba()
    best_svm = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=best_svm_ngram, sublinear_tf=True)),
        ("clf", CalibratedClassifierCV(
            estimator=LinearSVC(
                C=best_svm_c,
                class_weight="balanced",
                dual="auto",
                random_state=RANDOM_STATE,
            ),
            cv=cv_folds,
            method="sigmoid",
        )),
    ])
    best_svm.fit(X_train, y_train)

    start = time.perf_counter()
    y_pred_svm = best_svm.predict(X_test)
    latency_svm = ((time.perf_counter() - start) / len(X_test)) * 1000

    tmp_svm_path = os.path.join(ARTIFACT_DIR, "model_2_tfidf_svm.joblib")
    joblib.dump(best_svm, tmp_svm_path)
    size_svm = get_file_size_mb(tmp_svm_path)

    acc_svm = accuracy_score(y_test, y_pred_svm)
    prec_svm, rec_svm, f1_svm, _ = precision_recall_fscore_support(
        y_test, y_pred_svm, average="macro", zero_division=0
    )

    results.append({
        "Model": "TF-IDF + Linear SVM",
        "Best Params": str(grid_svm.best_params_),
        "Accuracy": round(acc_svm, 4),
        "Macro Precision": round(prec_svm, 4),
        "Macro Recall": round(rec_svm, 4),
        "Macro F1": round(f1_svm, 4),
        "Latency (ms/query)": round(latency_svm, 3),
        "Model Size (MB)": f"{size_svm} MB",
    })
    trained_artifacts["TF-IDF + Linear SVM"] = {
        "model_type": "sklearn_pipeline",
        "model_file": "model_2_tfidf_svm.joblib",
        "y_pred": y_pred_svm,
        "best_params": grid_svm.best_params_,
    }

    # --------------------------------------------------------------------------
    # MODEL 3: MULTILINGUAL SENTENCE-TRANSFORMER + LOGISTIC REGRESSION
    # --------------------------------------------------------------------------
    print(f">>> Melatih Model 3: {EMBEDDING_MODEL_NAME} + Classifier...")
    embedder = SentenceTransformer(EMBEDDING_MODEL_NAME)

    X_train_emb = embedder.encode(
        X_train.tolist(),
        batch_size=32,
        show_progress_bar=False,
        normalize_embeddings=True,
    )

    grid_st = GridSearchCV(
        estimator=LogisticRegression(
            max_iter=1000, class_weight="balanced", random_state=RANDOM_STATE
        ),
        param_grid={"C": [0.5, 1.0, 2.0, 5.0]},
        cv=cv_strategy,
        scoring="f1_macro",
        n_jobs=-1,
    )
    grid_st.fit(X_train_emb, y_train)
    best_st_clf = grid_st.best_estimator_

    # Hitung latency penuh (encoding + prediksi) agar perbandingan adil
    start = time.perf_counter()
    X_test_emb = embedder.encode(
        X_test.tolist(),
        batch_size=32,
        show_progress_bar=False,
        normalize_embeddings=True,
    )
    y_pred_st = best_st_clf.predict(X_test_emb)
    latency_st = ((time.perf_counter() - start) / len(X_test)) * 1000

    tmp_st_path = os.path.join(ARTIFACT_DIR, "model_3_multilingual_st_clf.joblib")
    joblib.dump(best_st_clf, tmp_st_path)
    size_st_clf = get_file_size_mb(tmp_st_path)

    acc_st = accuracy_score(y_test, y_pred_st)
    prec_st, rec_st, f1_st, _ = precision_recall_fscore_support(
        y_test, y_pred_st, average="macro", zero_division=0
    )

    results.append({
        "Model": "Multilingual Sentence-Transformer + LogReg",
        "Best Params": str(grid_st.best_params_),
        "Accuracy": round(acc_st, 4),
        "Macro Precision": round(prec_st, 4),
        "Macro Recall": round(rec_st, 4),
        "Macro F1": round(f1_st, 4),
        "Latency (ms/query)": round(latency_st, 3),
        "Model Size (MB)": f"{size_st_clf} MB (+ ~470 MB base encoder)",
    })
    trained_artifacts["Multilingual Sentence-Transformer + LogReg"] = {
        "model_type": "sentence_transformer_classifier",
        "model_file": "model_3_multilingual_st_clf.joblib",
        "embedding_model_name": EMBEDDING_MODEL_NAME,
        "y_pred": y_pred_st,
        "best_params": grid_st.best_params_,
    }

    # --------------------------------------------------------------------------
    # 4. TABEL PERBANDINGAN, LAPORAN DETAIL, & PENYIMPANAN MODEL TERBAIK
    # --------------------------------------------------------------------------
    results_df = pd.DataFrame(results).sort_values(
        by=["Macro F1", "Latency (ms/query)"], ascending=[False, True]
    ).reset_index(drop=True)

    print("\n=== 2. TABEL PERBANDINGAN MODEL (SALIN KE README.md) ===")
    print(format_markdown_table(results_df))

    results_df.to_csv(os.path.join(ARTIFACT_DIR, "comparison_results.csv"), index=False)

    # Pilih model terbaik berdasarkan Macro F1 tertinggi (tie-breaker: latency tercepat)
    best_model_name = results_df.iloc[0]["Model"]
    best_info = trained_artifacts[best_model_name]

    print(f"\n=== 3. DETAIL EVALUASI MODEL TERBAIK: {best_model_name} ===")
    print(classification_report(y_test, best_info["y_pred"], zero_division=0))

    labels_sorted = sorted(df[LABEL_COL].unique())
    cm = confusion_matrix(y_test, best_info["y_pred"], labels=labels_sorted)
    cm_df = pd.DataFrame(cm, index=labels_sorted, columns=labels_sorted)
    print("Confusion Matrix (Baris = Aktual, Kolom = Prediksi):")
    print(cm_df)

    # Simpan metadata model terbaik agar AE 2 tinggal load otomatis
    metadata = {
        "best_model_name": best_model_name,
        "model_type": best_info["model_type"],
        "model_file": best_info["model_file"],
        "embedding_model_name": best_info.get("embedding_model_name", None),
        "labels": labels_sorted,
        "metrics": {
            "accuracy": float(results_df.iloc[0]["Accuracy"]),
            "macro_precision": float(results_df.iloc[0]["Macro Precision"]),
            "macro_recall": float(results_df.iloc[0]["Macro Recall"]),
            "macro_f1": float(results_df.iloc[0]["Macro F1"]),
            "latency_ms_per_query": float(results_df.iloc[0]["Latency (ms/query)"]),
        },
    }
    metadata_path = os.path.join(ARTIFACT_DIR, "model_metadata.json")
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)

    print(f"\n[SELESAI] Seluruh artefak tersimpan di folder '{ARTIFACT_DIR}/'.")
    print(f"Model terpilih untuk AE 2: {best_info['model_file']} (lihat {metadata_path})")


if __name__ == "__main__":
    main()