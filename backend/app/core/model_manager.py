"""Lazy, thread-safe, strictly local model loader for DistilBERT."""

from __future__ import annotations

import gc
import os
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

# Establish Hugging Face offline flags before any Transformers import occurs.
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

import torch

from app.config import (
    ModelRegistryEntry,
    Settings,
    enforce_offline_env,
    load_model_registry_entry,
)

EXPECTED_ID2LABEL: dict[int, str] = {0: "negative", 1: "positive"}


class UnsupportedModelError(ValueError):
    """Raised when a caller requests a model not enabled in this vertical slice."""


class ModelNotAvailableError(RuntimeError):
    """Raised when required local model artifacts are missing."""


class ModelLoadError(RuntimeError):
    """Raised when local model artifacts exist but cannot be loaded or validated."""


@dataclass
class LoadedModelBundle:
    """In-memory handle for the loaded local DistilBERT model and tokenizer."""

    model_id: str
    display_name: str
    local_dir: Path
    device: str
    tokenizer: Any
    model: Any
    id2label: dict[int, str]


class DistilBertModelManager:
    """Manages lazy local loading, caching, and cleanup for DistilBERT."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        enforce_offline_env(settings)
        self._lock = threading.RLock()
        self._loaded: LoadedModelBundle | None = None
        self._registry_entry: ModelRegistryEntry = load_model_registry_entry(
            settings=settings,
            model_id=settings.default_model_id,
        )

    @property
    def lock(self) -> threading.RLock:
        """Expose re-entrant lock to serialize lazy loading and inference safely."""
        return self._lock

    @property
    def registry_entry(self) -> ModelRegistryEntry:
        return self._registry_entry

    @property
    def is_loaded(self) -> bool:
        with self._lock:
            return self._loaded is not None

    def resolve_device(self) -> str:
        """Determine execution device from configuration and local CUDA availability."""
        requested = self.settings.inference_device
        if requested == "cpu":
            return "cpu"
        if requested == "cuda":
            if not torch.cuda.is_available():
                raise ModelLoadError(
                    "INFERENCE_DEVICE is set to 'cuda', but CUDA is not available on this machine."
                )
            return "cuda"
        return "cuda" if torch.cuda.is_available() else "cpu"

    def check_local_artifacts(self) -> tuple[bool, str | None]:
        """Validate required local DistilBERT files without loading weights."""
        local_dir = self._registry_entry.local_path
        if not local_dir.is_dir():
            return (
                False,
                f"Local model directory '{local_dir}' does not exist. "
                "Export the fine-tuned DistilBERT checkpoint into models/distilbert before predicting.",
            )

        missing: list[str] = []
        if not (local_dir / "config.json").is_file():
            missing.append("config.json")
        if not (
            (local_dir / "model.safetensors").is_file()
            or (local_dir / "pytorch_model.bin").is_file()
        ):
            missing.append("model.safetensors (or pytorch_model.bin)")
        if not (local_dir / "tokenizer_config.json").is_file():
            missing.append("tokenizer_config.json")
        if not (
            (local_dir / "tokenizer.json").is_file()
            or (local_dir / "vocab.txt").is_file()
        ):
            missing.append("tokenizer.json (or vocab.txt)")

        if missing:
            missing_list = ", ".join(missing)
            return (
                False,
                f"Local DistilBERT directory '{local_dir}' is missing required artifact(s): "
                f"{missing_list}.",
            )

        return True, None

    def get_health_snapshot(self) -> dict[str, Any]:
        """Inspect readiness and load state without loading any model weights."""
        available, artifact_error = self.check_local_artifacts()
        device_error: str | None = None
        try:
            device = self.resolve_device()
        except ModelLoadError as exc:
            device = "unavailable"
            device_error = str(exc)

        with self._lock:
            loaded_models = [self._loaded.model_id] if self._loaded is not None else []
            model_loaded = self._loaded is not None

        combined_error = artifact_error or device_error
        is_ready = available and device_error is None

        return {
            "status": "ok" if is_ready else "degraded",
            "device": device,
            "default_model_id": self._registry_entry.id,
            "model_available": available,
            "model_loaded": model_loaded,
            "loaded_models": loaded_models,
            "model_error": combined_error,
        }

    def validate_model_id(self, model_id: str | None) -> str:
        """Ensure only the enabled local DistilBERT model is requested."""
        if model_id is None:
            return self._registry_entry.id

        normalized = model_id.strip()
        if normalized != self._registry_entry.id:
            raise UnsupportedModelError(
                f"Model '{model_id}' is not supported in this local DistilBERT slice. "
                f"Only '{self._registry_entry.id}' is currently enabled."
            )
        return normalized

    @staticmethod
    def _validate_id2label(raw_id2label: dict[Any, Any]) -> dict[int, str]:
        normalized: dict[int, str] = {}
        for key, value in raw_id2label.items():
            try:
                int_key = int(key)
            except (TypeError, ValueError) as exc:
                raise ModelLoadError(
                    f"Invalid label ID '{key}' in local model config.json."
                ) from exc
            normalized[int_key] = str(value).strip().lower()

        if normalized != EXPECTED_ID2LABEL:
            raise ModelLoadError(
                "Local DistilBERT config.json has an unexpected id2label mapping "
                f"({normalized}); expected {EXPECTED_ID2LABEL}."
            )
        return normalized

    def get_or_load(self, model_id: str | None = None) -> tuple[LoadedModelBundle, float]:
        """Return cached DistilBERT bundle or load it lazily strictly from local files."""
        self.validate_model_id(model_id)

        with self._lock:
            if self._loaded is not None:
                return self._loaded, 0.0

            available, artifact_error = self.check_local_artifacts()
            if not available:
                raise ModelNotAvailableError(
                    artifact_error or "Local DistilBERT artifacts are not available."
                )

            device = self.resolve_device()
            enforce_offline_env(self.settings)

            # Import Transformers lazily after offline environment flags are established.
            from transformers import AutoModelForSequenceClassification, AutoTokenizer

            local_dir = self._registry_entry.local_path
            load_start = time.perf_counter()
            tokenizer = None
            model = None
            try:
                tokenizer = AutoTokenizer.from_pretrained(
                    str(local_dir),
                    local_files_only=True,
                )
                model = AutoModelForSequenceClassification.from_pretrained(
                    str(local_dir),
                    local_files_only=True,
                )
                id2label = self._validate_id2label(getattr(model.config, "id2label", {}))
                model.to(device)
                model.eval()
            except ModelLoadError:
                del model, tokenizer
                gc.collect()
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()
                raise
            except Exception as exc:
                del model, tokenizer
                gc.collect()
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()
                raise ModelLoadError(
                    f"Failed to load local DistilBERT artifacts from '{local_dir}': {exc}"
                ) from exc

            if device == "cuda" and torch.cuda.is_available():
                torch.cuda.synchronize()
            load_time_ms = round((time.perf_counter() - load_start) * 1000.0, 2)

            self._loaded = LoadedModelBundle(
                model_id=self._registry_entry.id,
                display_name=self._registry_entry.display_name,
                local_dir=local_dir,
                device=device,
                tokenizer=tokenizer,
                model=model,
                id2label=id2label,
            )
            return self._loaded, load_time_ms

    def unload(self) -> None:
        """Release loaded model/tokenizer references and free RAM/VRAM."""
        with self._lock:
            if self._loaded is None:
                return
            used_cuda = self._loaded.device == "cuda"
            self._loaded.model = None
            self._loaded.tokenizer = None
            self._loaded = None

        gc.collect()
        if used_cuda and torch.cuda.is_available():
            torch.cuda.empty_cache()
