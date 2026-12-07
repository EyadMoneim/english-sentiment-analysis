# System Architecture — English Sentiment Analysis

This document describes the end-to-end architecture, component boundaries, data flow, model integration contract, and local runtime strategy for the **English Sentiment Analysis** project.

---

## 1. Architectural Principles

1. **Separation of Training and Inference**: Experimental notebook training (Google Colab) is isolated from local production inference (`backend/`).
2. **Reproducible Single Split**: Every model—the TF-IDF baseline and all six Transformers—trains and evaluates on the exact same stratified `train` / `val` / `test` split.
3. **Offline-First Local Execution**: Once dependencies and model checkpoints are downloaded to the local Windows machine, inference runs completely offline without external APIs, databases, or paid cloud services.
4. **Memory-Safe On-Demand Loading**: Models are loaded lazily on demand and unloaded explicitly so consumer GPUs and system RAM are never exhausted by holding all six Transformers in memory simultaneously.
5. **Centralized Metadata**: A single registry (`config/models_registry.json`) defines model IDs, owners, local checkpoint paths, and future extension hooks (quantization / LoRA).
6. **Practical Simplicity**: Plain FastAPI + React/Vite processes on `localhost`, keeping the codebase accessible to a 6-member university team.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Training["Offline / Cloud Training (Google Colab)"]
        RAW["IMDB Dataset (50k reviews)"]
        PREP["Shared Prep & Split Notebooks"]
        SHARED_ML["ml/ Shared Utilities"]
        BASE_NB["Baseline Notebook (TF-IDF + LogReg)"]
        T_NBS["6 Individual Transformer Notebooks"]
        EVAL_NB["Final Comparison Notebook"]

        RAW --> PREP
        SHARED_ML --> PREP
        PREP --> BASE_NB
        PREP --> T_NBS
        BASE_NB --> EVAL_NB
        T_NBS --> EVAL_NB
    end

    subgraph Artifacts["Local Storage (Git-ignored Weights & Data)"]
        SPLITS["data/processed/ (train, val, test)"]
        CKPTS["models/<model-id>/ (weights + tokenizer)"]
        RESULTS["results/ (metrics, comparison, explainability)"]
        REG["config/models_registry.json"]
    end

    subgraph LocalApp["Local Windows Runtime (Offline Inference)"]
        subgraph Backend["FastAPI Backend (localhost:8000)"]
            ROUTES["api/routes.py"]
            SCHEMAS["schemas/sentiment.py"]
            PRED_SVC["services/prediction_service.py"]
            COMP_SVC["services/comparison_service.py"]
            MGR["core/model_manager.py"]
        end

        subgraph Frontend["React + Vite + TS Frontend (localhost:5173)"]
            PAGES["pages/ (Predict, Compare, Metrics)"]
            UI["components/ & hooks/"]
            CLIENT["api/ HTTP Client"]
        end
    end

    PREP --> SPLITS
    BASE_NB --> CKPTS
    T_NBS --> CKPTS
    EVAL_NB --> RESULTS

    REG --> MGR
    CKPTS --> MGR
    RESULTS --> ROUTES

    CLIENT <-->|"JSON over HTTP (REST)"| ROUTES
    ROUTES --> SCHEMAS
    ROUTES --> PRED_SVC
    ROUTES --> COMP_SVC
    PRED_SVC --> MGR
    COMP_SVC --> MGR
```

---

## 3. Component Responsibilities

| Component | Location | Responsibility |
| :--- | :--- | :--- |
| **Central Configuration** | `config/models_registry.json`, `.env.example` | Declares all supported models (ID, display name, owner, checkpoint path, type, optional quantization/adapter fields) and runtime settings (ports, device, cache limit, offline flags). |
| **Dataset Storage** | `data/raw/`, `data/processed/` | Holds the raw 50,000-review IMDB dataset and the single shared stratified `train` / `val` / `test` split. Excluded from Git. |
| **Shared ML Utilities** | `ml/` | Reusable Python modules for deterministic preprocessing (`preprocessing.py`), splitting (`splitting.py`), and consistent metric computation (`metrics.py`), plus `experiments/` for future quantization or LoRA work. |
| **Shared & Team Notebooks** | `notebooks/shared/`, `notebooks/models/` | Isolated notebooks for dataset exploration, shared splitting, TF-IDF + Logistic Regression baseline, 6 member-owned Transformer fine-tuning workflows, and cross-model comparison. |
| **Local Model Checkpoints** | `models/<model-id>/` | Stores exported fine-tuned weights, config files, and tokenizers (or serialized baseline pipeline) locally for offline loading. Excluded from Git. |
| **Evaluation & Explainability** | `results/{metrics,comparison,explainability}/` | Stores per-model evaluation summaries, confusion matrices, cross-model comparison charts/tables, and future explainability artifacts (e.g., token attributions). |
| **Backend API Layer** | `backend/app/main.py`, `backend/app/api/routes.py`, `backend/app/schemas/sentiment.py` | Exposes HTTP endpoints, CORS configuration for `localhost:5173`, and strict Pydantic request/response validation. |
| **Model Lifecycle Manager** | `backend/app/core/model_manager.py` | Discovers available local checkpoints from `models_registry.json`, handles lazy loading, enforces the `MAX_LOADED_MODELS` limit, and explicitly frees RAM/VRAM on unload. |
| **Inference Services** | `backend/app/services/prediction_service.py`, `comparison_service.py` | Encapsulates single-model inference, consistent preprocessing/postprocessing, latency timing, and sequential multi-model comparison across all available models. |
| **Frontend Application** | `frontend/` | Provides a responsive React + TypeScript interface for single-model prediction, model selection, side-by-side 6-model comparison, and evaluation inspection. |

---

## 4. End-to-End Data Flow (Training to Local Inference)

### Phase A: Dataset Preparation & Shared Split
1. The team obtains the 50,000-row IMDB dataset (`review`, `sentiment` with classes `positive` / `negative`) and places it in `data/raw/`.
2. `notebooks/shared/01_dataset_inspection_and_prep.ipynb` inspects class balance, text length distributions, HTML artifacts (such as `<br />`), and missing/duplicate entries.
3. `notebooks/shared/02_shared_data_split.ipynb` applies the shared split contract (e.g., stratified 80% train / 10% validation / 10% test with a fixed seed) and saves deterministic split files into `data/processed/`.
4. All team members use the exact same split files (shared via Google Drive or Hugging Face Datasets) to guarantee fair benchmarking.

### Phase B: Baseline & Individual Model Training (Google Colab)
1. `notebooks/shared/03_baseline_tfidf_logreg.ipynb` trains the TF-IDF + Logistic Regression baseline on the shared split and exports its artifact to `models/baseline_tfidf_logreg/` plus metrics to `results/metrics/`.
2. Each team member runs their dedicated notebook in `notebooks/models/` on Google Colab GPU:
   - Fine-tunes their assigned Transformer checkpoint on the shared `train` split and tunes/selects the best checkpoint using `val`.
   - Evaluates the best checkpoint once on the held-out `test` split using the shared metrics definition.
   - Exports the fine-tuned model weights and tokenizer via `model.save_pretrained(...)` and `tokenizer.save_pretrained(...)` (optionally pushing to Hugging Face Hub or saving to Google Drive).
   - Saves a standardized evaluation JSON file into `results/metrics/`.

### Phase C: Local Consolidation & Cross-Model Evaluation
1. Trained checkpoints are downloaded into their matching folders under `models/<model-id>/`.
2. `notebooks/shared/04_final_model_comparison.ipynb` aggregates all metric files from `results/metrics/` into unified comparison tables and plots saved under `results/comparison/`.

### Phase D: Local Offline Inference (Windows)
1. The user starts the FastAPI backend (`localhost:8000`) and React frontend (`localhost:5173`).
2. The user enters an English review in the UI and either selects a single model or triggers a 6-model comparison.
3. The backend loads the required checkpoint from `models/<model-id>/` with `local_files_only=True`, runs inference, records latency and class probabilities, and returns structured JSON to the frontend.

---

## 5. Model Integration Contract

To make all six Transformer models and the baseline interchangeable in the backend without model-specific hacks, every model must follow a uniform integration contract:

### Label Mapping Convention
Every model must preserve identical label IDs:
- `0` -> `negative`
- `1` -> `positive`

For Hugging Face models, `id2label` and `label2id` should be saved directly in `config.json`:
```json
{
  "id2label": { "0": "negative", "1": "positive" },
  "label2id": { "0": "negative", "1": "positive" }
}
```

### Required Local Directory Layout
Each Transformer checkpoint folder under `models/<model-id>/` must contain the full self-contained output of `save_pretrained()`:
- `config.json`
- Model weights (`model.safetensors` preferred, or `pytorch_model.bin`)
- Tokenizer files (`tokenizer.json`, `tokenizer_config.json`, `vocab.txt` / `spm.model` / `merges.txt`, `special_tokens_map.json`)

The baseline folder `models/baseline_tfidf_logreg/` stores its serialized scikit-learn pipeline (e.g., `pipeline.joblib`) and metadata (`metadata.json`).

### Registry-Driven Discovery
`config/models_registry.json` acts as the single source of truth. At runtime, `model_manager.py` reads the registry and checks whether each model's `local_path` exists and contains valid files, reporting each model's status (`available` vs `missing`) to the frontend so partially downloaded setups still work gracefully.

---

## 6. Local Model Loading & Memory Management Strategy

Loading all six Transformer checkpoints at once can consume several gigabytes of GPU VRAM and system RAM. The backend therefore uses an explicit **on-demand lifecycle**:

1. **Lazy Initialization**: Startup (`uvicorn`) loads only `config/models_registry.json` and verifies local directories—no model weights are loaded at boot.
2. **Single Active Slot (`MAX_LOADED_MODELS=1`)**:
   - When a prediction requests model `A`, `model_manager.py` checks if `A` is already loaded.
   - If model `B` is currently loaded and cache capacity is reached, `model_manager.py` unloads `B` first:
     - Moves references out of the active cache and deletes model + tokenizer objects.
     - Calls `gc.collect()`.
     - Calls `torch.cuda.empty_cache()` when running on CUDA.
   - Loads `A` from `models/<model-id>/` using `local_files_only=True` and sets `model.eval()`.
3. **Device Selection (`INFERENCE_DEVICE`)**:
   - `auto`: Uses CUDA if `torch.cuda.is_available()` is `True`, otherwise falls back cleanly to CPU.
   - `cuda` / `cpu`: Forces a specific execution target.
4. **Sequential Multi-Model Comparison**:
   - When comparing all six models on the same review, `comparison_service.py` iterates through the selected models sequentially (or reuses the currently loaded model first to save one reload), running inference under `torch.inference_mode()` and unloading each model before loading the next.
   - Each model's response includes its predicted label, confidence score, per-class probabilities, and inference latency (plus optional load time reported separately so inference speed remains transparent).
5. **Concurrency Safety**:
   - A thread/async lock inside `model_manager.py` prevents two simultaneous requests from racing to load/unload models on the same GPU.
6. **Offline Guarantee**:
   - `.env` sets `HF_HUB_OFFLINE=1` and `TRANSFORMERS_OFFLINE=1`, and all Hugging Face loaders pass `local_files_only=True` so no network calls occur during inference.

---

## 7. Backend ↔ Frontend Communication

The frontend (`http://localhost:5173`) communicates with the FastAPI backend (`http://localhost:8000`) via JSON over HTTP, with CORS restricted to local frontend origins via `CORS_ORIGINS`.

### Planned API Surface (To Be Implemented Later)
| Method | Planned Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend liveness, active device (`cuda`/`cpu`), and currently loaded model. |
| `GET` | `/api/models` | Lists all registered models, team owners, checkpoint availability, and load state. |
| `POST` | `/api/models/{model_id}/load` | Preloads a specific model into memory on demand. |
| `POST` | `/api/models/{model_id}/unload` | Explicitly unloads a model to free RAM/VRAM. |
| `POST` | `/api/predict` | Runs single-model sentiment prediction for a submitted review and chosen `model_id`. |
| `POST` | `/api/compare` | Runs sequential multi-model comparison across all (or selected) available models on one review. |
| `GET` | `/api/results/summary` | Serves saved offline evaluation metrics from `results/` for dashboard display. |

---

## 8. Planned Extension Points

The architecture cleanly anticipates future enhancements without complicating the initial implementation:

- **Real-Time Sentiment Analysis**:
  - Frontend: `frontend/src/hooks/` is reserved for a debounced input hook targeting a fast model (such as DistilBERT, ELECTRA-small, or TF-IDF baseline) with request cancellation (`AbortController`).
  - Backend: `backend/app/api/routes.py` can later expose either a lightweight debounced HTTP endpoint or a WebSocket stream reusing `prediction_service.py` without changing model loading logic.
- **Quantization & LoRA / PEFT Experiments**:
  - Experimental scripts and notebooks live under `ml/experiments/`.
  - `config/models_registry.json` already reserves `quantization` (e.g., `dynamic_int8`, `4bit`) and `adapter_path` fields so `model_manager.py` can later support quantized or LoRA-adapted checkpoints without breaking the registry schema.
- **Explainability**:
  - `results/explainability/` stores offline interpretability outputs (e.g., token importance, attention summaries, LIME/SHAP explanations), and single-model prediction responses can optionally extend to return token-level attribution scores.
