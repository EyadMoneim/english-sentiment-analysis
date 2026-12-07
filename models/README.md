# Local Model Checkpoints (`models/`)

This directory stores downloaded fine-tuned model weights, configs, and tokenizers for **offline local inference** on Windows.

> **Important:** Model weight files (`*.safetensors`, `*.bin`, `*.pt`, `*.joblib`, etc.) are excluded from Git via `.gitignore`. Only directory placeholders and this documentation are version-controlled.

## Directory Layout

| Folder | Model | Owner | Expected Contents |
| :--- | :--- | :--- | :--- |
| `baseline_tfidf_logreg/` | TF-IDF + Logistic Regression | Shared Team | Serialized scikit-learn pipeline (`pipeline.joblib`) + `metadata.json` |
| `distilbert/` | DistilBERT | Eyad | `save_pretrained()` output (weights, `config.json`, tokenizer files) |
| `electra-small/` | ELECTRA-small | Esmat | `save_pretrained()` output (weights, `config.json`, tokenizer files) |
| `bert-base/` | BERT-base | Sara | `save_pretrained()` output (weights, `config.json`, tokenizer files) |
| `roberta-base/` | RoBERTa-base | Abdelrahman | `save_pretrained()` output (weights, `config.json`, tokenizer files) |
| `albert-base-v2/` | ALBERT-base-v2 | Hatem | `save_pretrained()` output (weights, `config.json`, tokenizer files) |
| `deberta-v3-small/` | DeBERTa-v3-small | Moatasem | `save_pretrained()` output (weights, `config.json`, tokenizer files) |

## Export Checklist (Before Copying Here)
1. Save both the fine-tuned model **and** its tokenizer to the same folder (`model.save_pretrained(out_dir)` and `tokenizer.save_pretrained(out_dir)`).
2. Confirm `config.json` includes `id2label: {"0": "negative", "1": "positive"}` and `label2id: {"negative": 0, "positive": 1}`.
3. Prefer `safetensors` format (`safe_serialization=True`) for safer and faster local loading.
4. Ensure folder names match `local_path` in `config/models_registry.json`.
