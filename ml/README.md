# Shared ML Utilities (`ml/`)

This package contains shared Python helpers used across training notebooks (in Google Colab or locally) and evaluation workflows so that all six Transformer models and the baseline follow identical preprocessing, splitting, and metric calculation standards.

## Planned Modules
- `preprocessing.py` — Shared text normalization helpers (e.g., whitespace cleanup, optional `<br />` HTML tag handling).
- `splitting.py` — Deterministic stratified train/validation/test split logic using a fixed random seed.
- `metrics.py` — Unified evaluation metrics (Accuracy, Precision, Recall, Macro/Binary F1, Confusion Matrix) and standardized JSON export helpers.
- `experiments/` — Reserved for future quantization (e.g., dynamic INT8 / 4-bit) or LoRA/PEFT fine-tuning experiments.

> **Note:** Keep training-only dependencies and utilities here, separate from `backend/` production inference code.
