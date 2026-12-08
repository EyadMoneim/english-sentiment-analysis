# English Sentiment Analysis

A modular university AI/ML project for **binary sentiment classification (`positive` / `negative`) on English movie reviews** using the 50,000-review **IMDB dataset**.

The project compares a shared **TF-IDF + Logistic Regression** baseline against **six fine-tuned Transformer models**, bundled into an offline-capable local web application running on Windows (**FastAPI** backend + **React / Vite / TypeScript** frontend).

> **Current Project Status:** The foundational architecture and project structure are in place. Model training and local application integration are being developed by the team.

---

## Dataset

The project uses the IMDB Movie Reviews dataset containing 50,000 English reviews.

### Dataset Files

- `raw/IMDB Dataset.csv` — Original IMDB dataset.
- `processed/imdb_cleaned.csv` — Cleaned dataset.
- `processed/train.csv` — Training split.
- `processed/validation.csv` — Validation split.
- `processed/test.csv` — Testing split.

Large CSV files are tracked using **Git Large File Storage (Git LFS)**.

### Expected Schema

- Input column: `review` (string).
- Target column: `sentiment` (`positive` or `negative`).

### Label Mapping Standard

All models must map classes consistently:

- `negative` → `0`
- `positive` → `1`

---

## Technology Stack

### Machine Learning & Evaluation

- **Python 3.10+**
- **PyTorch**
- **Hugging Face Transformers** & **Hugging Face Datasets**
- **Scikit-learn**
- **Google Colab** (GPU training)
- **Hugging Face Hub** (optional checkpoint storage/transfer)

### Backend

- **FastAPI** + **Uvicorn** (`http://localhost:8000`)
- **PyTorch / Transformers** for local on-demand offline inference

### Frontend

- **React** + **Vite** + **TypeScript** (`http://localhost:5173`)

### Runtime Strategy

- Runs locally on **Windows** with no database, Docker, or paid cloud hosting.
- Models are stored locally under `models/` and loaded **on demand** (one active model at a time by default) to protect RAM and GPU VRAM.
- Supports **fully offline inference** once dependencies and model checkpoints are downloaded.

---

## Team & Model Assignments

| # | Model | Suggested Base Checkpoint | Assigned Member | Notebook Path | Local Checkpoint Path |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 0 | **TF-IDF + Logistic Regression** *(Baseline)* | N/A (Scikit-learn) | Shared Team | `notebooks/shared/03_baseline_tfidf_logreg.ipynb` | `models/baseline_tfidf_logreg/` |
| 1 | **DistilBERT** | `distilbert-base-uncased` | **Eyad** | `notebooks/models/distilbert_eyad.ipynb` | `models/distilbert/` |
| 2 | **ELECTRA-small** | `google/electra-small-discriminator` | **Esmat** | `notebooks/models/electra_small_esmat.ipynb` | `models/electra-small/` |
| 3 | **BERT-base** | `bert-base-uncased` | **Sara** | `notebooks/models/bert_base_sara.ipynb` | `models/bert-base/` |
| 4 | **RoBERTa-base** | `roberta-base` | **Abdelrahman** | `notebooks/models/roberta_base_abdelrahman.ipynb` | `models/roberta-base/` |
| 5 | **ALBERT-base-v2** | `albert-base-v2` | **Hatem** | `notebooks/models/albert_base_v2_hatem.ipynb` | `models/albert-base-v2/` |
| 6 | **DeBERTa-v3-small** | `microsoft/deberta-v3-small` | **Moatasem** | `notebooks/models/deberta_v3_small_moatasem.ipynb` | `models/deberta-v3-small/` |

---

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── ARCHITECTURE.md
├── README.md
├── config/
│   └── models_registry.json
├── data/
│   ├── README.md
│   ├── raw/
│   └── processed/
├── raw/
│   └── IMDB Dataset.csv
├── processed/
│   ├── imdb_cleaned.csv
│   ├── train.csv
│   ├── validation.csv
│   └── test.csv
├── ml/
│   ├── README.md
│   ├── requirements.txt
│   ├── preprocessing.py
│   ├── splitting.py
│   ├── metrics.py
│   └── experiments/
├── notebooks/
│   ├── README.md
│   ├── shared/
│   └── models/
│       └── bert_base_sara.ipynb
├── models/
│   ├── README.md
│   ├── baseline_tfidf_logreg/
│   ├── distilbert/
│   ├── electra-small/
│   ├── bert-base/
│   ├── roberta-base/
│   ├── albert-base-v2/
│   └── deberta-v3-small/
├── results/
│   ├── README.md
│   ├── metrics/
│   ├── comparison/
│   └── explainability/
├── backend/
│   ├── README.md
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── api/
│       │   └── routes.py
│       ├── schemas/
│       │   └── sentiment.py
│       ├── core/
│       │   └── model_manager.py
│       └── services/
└── frontend/
    ├── README.md
    ├── package.json
    ├── index.html
    ├── vite.config.ts
    ├── tsconfig.json
    ├── .env.example
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── api/
        ├── components/
        ├── hooks/
        ├── pages/
        └── types/
```

For architectural diagrams, memory management details, and the backend/frontend communication plan, see [`ARCHITECTURE.md`](ARCHITECTURE.md).

---

## Planned Execution Workflow

### 1. Dataset Preparation & Shared Split

- Inspect the 50,000-review IMDB dataset in `notebooks/shared/01_dataset_inspection_and_prep.ipynb`.
- Generate a single deterministic stratified `train` / `validation` / `test` split in `notebooks/shared/02_shared_data_split.ipynb` and distribute it to all six members.

### 2. Baseline Modeling

- Train and evaluate TF-IDF + Logistic Regression in `notebooks/shared/03_baseline_tfidf_logreg.ipynb`.
- Export the baseline artifact to `models/baseline_tfidf_logreg/` and metrics to `results/metrics/`.

### 3. Parallel Transformer Training (Google Colab)

- Each member fine-tunes their assigned model in `notebooks/models/` using the shared dataset split and consistent label mapping (`0: negative`, `1: positive`).
- Export each fine-tuned model and tokenizer using `save_pretrained()`.
- Save test metrics to `results/metrics/`.

### 4. Final Model Comparison

- Run `notebooks/shared/04_final_model_comparison.ipynb` to produce unified evaluation tables and charts under `results/comparison/`.

### 5. Local Integration & Inference App (Windows)

- Download all exported checkpoints into their corresponding folders under `models/`.
- Copy `.env.example` to `.env` and `frontend/.env.example` to `frontend/.env`.
- Start the FastAPI backend on `http://localhost:8000` and the React frontend on `http://localhost:5173`.
- Test single-model prediction, model switching (load/unload), and six-model comparison offline.