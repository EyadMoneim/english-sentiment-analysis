# Backend Service (`backend/`)

Local **FastAPI + Uvicorn** inference server intended to run on Windows at `http://localhost:8000`.

> **Status:** Structural placeholders only. API endpoints, model loading, and inference logic have not been implemented yet.

## Module Structure

```text
backend/
├── requirements.txt           # Backend & local inference dependencies
└── app/
    ├── main.py                # FastAPI app factory, CORS middleware, lifespan hooks
    ├── config.py              # Environment settings (.env) & registry path resolution
    ├── api/
    │   └── routes.py          # REST endpoints (health, models, load/unload, predict, compare)
    ├── schemas/
    │   └── sentiment.py       # Pydantic request & response models
    ├── core/
    │   └── model_manager.py   # On-demand loading, caching (MAX_LOADED_MODELS), RAM/VRAM unload
    └── services/
        ├── prediction_service.py  # Single-model prediction orchestration
        └── comparison_service.py  # Sequential multi-model comparison across all 6 Transformers
```

## Runtime Notes
- Reads model definitions from `../config/models_registry.json`.
- Loads local checkpoints from `../models/<model-id>/` with `local_files_only=True` for offline inference.
- Unloads inactive models explicitly to keep GPU VRAM and system RAM usage low.
