# English Sentiment Analysis

A modular university AI/ML project for **binary sentiment classification (`positive` / `negative`) on English movie reviews** using the 50,000-review **IMDB dataset**.

The project compares a shared **TF-IDF + Logistic Regression** baseline against **six fine-tuned Transformer models**, bundled into an offline-capable local web application running on Windows (`FastAPI` backend + `React / Vite / TypeScript` frontend).

> **Current Project Status:** Foundational architecture, directory structure, configuration placeholders, and documentation are in place. Model training, backend logic, and frontend UI implementation have not started yet.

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
| 0 | **TF-IDF + Logistic Regression** *(Baseline)* | N/A (Scikit-learn) | Shared Team | [`03_baseline_tfidf_logreg.ipynb`](notebooks/shared/03_baseline_tfidf_logreg.ipynb) | `models/baseline_tfidf_logreg/` |
| 1 | **DistilBERT** | `distilbert-base-uncased` | **Eyad** | [`distilbert_eyad.ipynb`](notebooks/models/distilbert_eyad.ipynb) | `models/distilbert/` |
| 2 | **ELECTRA-small** | `google/electra-small-discriminator` | **Esmat** | [`electra_small_esmat.ipynb`](notebooks/models/electra_small_esmat.ipynb) | `models/electra-small/` |
| 3 | **BERT-base** | `bert-base-uncased` | **Sara** | [`bert_base_sara.ipynb`](notebooks/models/bert_base_sara.ipynb) | `models/bert-base/` |
| 4 | **RoBERTa-base** | `roberta-base` | **Abdelrahman** | [`roberta_base_abdelrahman.ipynb`](notebooks/models/roberta_base_abdelrahman.ipynb) | `models/roberta-base/` |
| 5 | **ALBERT-base-v2** | `albert-base-v2` | **Hatem** | [`albert_base_v2_hatem.ipynb`](notebooks/models/albert_base_v2_hatem.ipynb) | `models/albert-base-v2/` |
| 6 | **DeBERTa-v3-small** | `microsoft/deberta-v3-small` | **Moatasem** | [`deberta_v3_small_moatasem.ipynb`](notebooks/models/deberta_v3_small_moatasem.ipynb) | `models/deberta-v3-small/` |

---

## Project Structure

```text
.
├── .env.example                 # Backend & runtime environment configuration template
├── .gitignore                   # Ignores venvs, node_modules, datasets, and model weights
├── ARCHITECTURE.md              # Detailed system architecture and design decisions
├── README.md                    # Project overview and workflow guide
├── config/
│   └── models_registry.json     # Central metadata registry for baseline + 6 Transformers
├── data/
│   ├── README.md                # Dataset schema and split guidelines
│   ├── raw/                     # Raw IMDB 50k dataset (Git-ignored)
│   └── processed/               # Shared train/val/test splits (Git-ignored)
├── ml/
│   ├── README.md                # Shared Python ML utilities guide
│   ├── requirements.txt         # Optional local ML/notebook dependency manifest
│   ├── preprocessing.py         # Shared text cleaning placeholder
│   ├── splitting.py             # Shared deterministic split placeholder
│   ├── metrics.py               # Shared evaluation metrics placeholder
│   └── experiments/             # Reserved for future quantization / LoRA experiments
├── notebooks/
│   ├── README.md                # Notebook execution order & Colab workflow conventions
│   ├── shared/                  # Dataset prep, shared split, baseline, final comparison
│   └── models/                  # Individual fine-tuning notebooks (1 per team member)
├── models/
│   ├── README.md                # Local checkpoint structure & offline loading guide
│   ├── baseline_tfidf_logreg/   # Exported TF-IDF + LogReg pipeline (Git-ignored)
│   ├── distilbert/              # Eyad's exported checkpoint (Git-ignored)
│   ├── electra-small/           # Esmat's exported checkpoint (Git-ignored)
│   ├── bert-base/               # Sara's exported checkpoint (Git-ignored)
│   ├── roberta-base/            # Abdelrahman's exported checkpoint (Git-ignored)
│   ├── albert-base-v2/          # Hatem's exported checkpoint (Git-ignored)
│   └── deberta-v3-small/        # Moatasem's exported checkpoint (Git-ignored)
├── results/
│   ├── README.md                # Evaluation & explainability artifact conventions
│   ├── metrics/                 # Per-model test metrics & confusion matrices
│   ├── comparison/              # Cross-model benchmark tables & plots
│   └── explainability/          # Future token attribution / interpretability outputs
├── backend/
│   ├── README.md                # Backend structure & module guide
│   ├── requirements.txt         # FastAPI + local inference dependencies
│   └── app/
│       ├── main.py              # FastAPI app entry point placeholder
│       ├── config.py            # Environment & registry settings placeholder
│       ├── api/routes.py        # REST API endpoints placeholder
│       ├── schemas/sentiment.py # Request/response schemas placeholder
│       ├── core/model_manager.py# On-demand loading & VRAM/RAM management placeholder
│       └── services/            # Single-model prediction & multi-model comparison placeholders
├── frontend/
│   ├── README.md                # Frontend structure & setup guide
│   ├── package.json             # React + Vite + TypeScript dependency manifest
│   ├── index.html               # Vite document entry point
│   ├── vite.config.ts           # Vite + React configuration
│   ├── tsconfig.json            # TypeScript configuration
│   ├── .env.example             # Frontend API base URL template
│   └── src/
│       ├── App.tsx              # Placeholder app shell
│       ├── main.tsx             # React entry point
│       ├── api/                 # Reserved API client folder
│       ├── components/          # Reserved component folder
│       ├── hooks/               # Reserved hooks folder
│       ├── pages/               # Reserved pages folder
│       └── types/               # Reserved types folder
└── docs/
    └── README.md                # Supplementary documentation index
```

For architectural diagrams, memory management details, and the backend/frontend communication plan, see [`ARCHITECTURE.md`](ARCHITECTURE.md).

---

## Planned Execution Workflow

1. **Dataset Preparation & Shared Split**
   - Inspect the 50,000-review IMDB dataset in `notebooks/shared/01_dataset_inspection_and_prep.ipynb`.
   - Generate a single deterministic stratified `train` / `val` / `test` split in `notebooks/shared/02_shared_data_split.ipynb` and distribute it to all 6 members.
2. **Baseline Modeling**
   - Train and evaluate TF-IDF + Logistic Regression in `notebooks/shared/03_baseline_tfidf_logreg.ipynb`.
   - Export the baseline artifact to `models/baseline_tfidf_logreg/` and metrics to `results/metrics/`.
3. **Parallel Transformer Training (Google Colab)**
   - Each member fine-tunes their assigned model in `notebooks/models/<model>_<member>.ipynb` using the shared split and consistent label mapping (`0: negative`, `1: positive`).
   - Export each fine-tuned model + tokenizer (`save_pretrained()`) and save test metrics to `results/metrics/`.
4. **Final Model Comparison**
   - Run `notebooks/shared/04_final_model_comparison.ipynb` to produce unified evaluation tables and charts under `results/comparison/`.
5. **Local Integration & Inference App (Windows)**
   - Download all exported checkpoints into their corresponding folders under `models/`.
   - Copy `.env.example` to `.env` (and `frontend/.env.example` to `frontend/.env`).
   - Implement and start the FastAPI backend on `http://localhost:8000` and the React frontend on `http://localhost:5173`.
   - Test single-model prediction, model switching (load/unload), and 6-model comparison offline.


