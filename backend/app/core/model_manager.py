"""Lazy, thread-safe, registry-driven, strictly local Transformer model loader.

Designed for 4 GB VRAM GPUs (e.g., RTX 3050 Laptop GPU): keeps at most one
Transformer model resident in GPU memory at a time and safely unloads the
previous model before loading a newly requested one.
"""

from __future__ import annotations

import gc
import json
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
    load_model_registry,
)

EXPECTED_ID2LABEL: dict[int, str] = {0: "negative", 1: "positive"}


class UnsupportedModelError(ValueError):
    """Raised when a caller requests a model ID not enabled in the local backend."""


class ModelNotAvailableError(RuntimeError):
    """Raised when required local model artifacts are missing or incomplete."""


class ModelLoadError(RuntimeError):
    """Raised when local model artifacts exist but cannot be loaded or validated."""


@dataclass
class LoadedModelBundle:
    """In-memory handle for a loaded local Transformer model and tokenizer."""

    model_id: str
    display_name: str
    local_dir: Path
    device: str
    tokenizer: Any
    model: Any
    id2label: dict[int, str]


class LocalModelManager:
    """Registry-driven manager for lazy local loading, single-slot VRAM switching, and cleanup."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        enforce_offline_env(settings)
        self._lock = threading.RLock()
        self._loaded: LoadedModelBundle | None = None

        entries = load_model_registry(settings)
        self._ordered_registry_entries: tuple[ModelRegistryEntry, ...] = tuple(entries)
        self._registry_by_id: dict[str, ModelRegistryEntry] = {
            entry.id: entry for entry in entries
        }

        enabled_ids = settings.enabled_model_id_list
        missing_in_registry = [
            model_id for model_id in enabled_ids if model_id not in self._registry_by_id
        ]
        if missing_in_registry:
            raise RuntimeError(
                f"Enabled model(s) {missing_in_registry} were not found in "
                f"'{settings.registry_file}'."
            )

        self._enabled_model_ids: tuple[str, ...] = tuple(enabled_ids)
        if settings.default_model_id not in self._registry_by_id:
            raise RuntimeError(
                f"Default model '{settings.default_model_id}' was not found in "
                f"'{settings.registry_file}'."
            )

    @property
    def lock(self) -> threading.RLock:
        """Expose re-entrant lock to serialize lazy loading, switching, and inference safely."""
        return self._lock

    @property
    def enabled_model_ids(self) -> tuple[str, ...]:
        """Return canonical model IDs enabled for local inference."""
        return self._enabled_model_ids

    @property
    def registry_entry(self) -> ModelRegistryEntry:
        """Return default model registry entry (preserved for backward compatibility)."""
        return self._registry_by_id[self.settings.default_model_id]

    def get_registry_entry(self, model_id: str) -> ModelRegistryEntry:
        """Look up a model's registry entry by canonical ID."""
        entry = self._registry_by_id.get(model_id)
        if entry is None:
            raise UnsupportedModelError(
                f"Model '{model_id}' is not registered in '{self.settings.registry_file}'."
            )
        return entry

    def list_registry_entries(self) -> list[ModelRegistryEntry]:
        """Return all model entries from config/models_registry.json in registry order."""
        return list(self._ordered_registry_entries)

    @property
    def is_loaded(self) -> bool:
        with self._lock:
            return self._loaded is not None

    @property
    def loaded_model_id(self) -> str | None:
        with self._lock:
            return self._loaded.model_id if self._loaded is not None else None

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

    def validate_model_id(self, model_id: str | None) -> str:
        """Validate that the requested model ID is enabled for local inference."""
        if model_id is None:
            return self.settings.default_model_id

        normalized = model_id.strip()
        if normalized not in self._enabled_model_ids:
            enabled_display = ", ".join(f"'{mid}'" for mid in self._enabled_model_ids)
            raise UnsupportedModelError(
                f"Model '{model_id}' is not supported for local inference. "
                f"Enabled models: {enabled_display}."
            )
        return normalized

    def check_local_artifacts(self, model_id: str | None = None) -> tuple[bool, str | None]:
        """Validate required local Transformer files on disk without loading model weights."""
        resolved_id = (
            self.settings.default_model_id if model_id is None else model_id.strip()
        )
        entry = self._registry_by_id.get(resolved_id)
        if entry is None:
            return False, f"Model '{resolved_id}' is not registered in config/models_registry.json."

        local_dir = entry.local_path
        if not local_dir.is_dir():
            return (
                False,
                f"Local {entry.display_name} directory '{local_dir}' does not exist. "
                f"Export the fine-tuned {entry.display_name} checkpoint into models/{entry.id} before predicting.",
            )

        missing: list[str] = []
        config_path = local_dir / "config.json"
        if not config_path.is_file():
            missing.append("config.json")
        if not (
            (local_dir / "model.safetensors").is_file()
            or (local_dir / "pytorch_model.bin").is_file()
        ):
            missing.append("model.safetensors (or pytorch_model.bin)")
        if not (local_dir / "tokenizer_config.json").is_file():
            missing.append("tokenizer_config.json")

        has_tokenizer_vocab = (
            (local_dir / "tokenizer.json").is_file()
            or (local_dir / "vocab.txt").is_file()
            or (
                (local_dir / "vocab.json").is_file()
                and (local_dir / "merges.txt").is_file()
            )
        )
        if not has_tokenizer_vocab:
            missing.append("tokenizer.json (or vocab.txt / vocab.json + merges.txt)")

        if missing:
            missing_list = ", ".join(missing)
            return (
                False,
                f"Local {entry.display_name} directory '{local_dir}' is missing required artifact(s): "
                f"{missing_list}.",
            )

        # Lightweight corruption check on config.json without loading weights.
        try:
            parsed_config = json.loads(config_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            return (
                False,
                f"Local {entry.display_name} config.json at '{config_path}' is unreadable or corrupt: {exc}",
            )
        if not isinstance(parsed_config, dict):
            return (
                False,
                f"Local {entry.display_name} config.json at '{config_path}' must contain a JSON object.",
            )

        return True, None

    def get_health_snapshot(self) -> dict[str, Any]:
        """Inspect readiness and load state without loading any model weights."""
        default_id = self.settings.default_model_id
        available, artifact_error = self.check_local_artifacts(default_id)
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
            "default_model_id": default_id,
            "model_available": available,
            "model_loaded": model_loaded,
            "loaded_models": loaded_models,
            "model_error": combined_error,
        }

    def get_models_snapshot(self) -> dict[str, Any]:
        """Return metadata, local artifact availability, and load state for all registry models."""
        try:
            device = self.resolve_device()
            device_error: str | None = None
        except ModelLoadError as exc:
            device = "unavailable"
            device_error = str(exc)

        with self._lock:
            loaded_id = self._loaded.model_id if self._loaded is not None else None
            loaded_models = [loaded_id] if loaded_id is not None else []

        items: list[dict[str, Any]] = []
        for entry in self._ordered_registry_entries:
            is_enabled = entry.id in self._enabled_model_ids
            if is_enabled:
                artifacts_ok, artifact_error = self.check_local_artifacts(entry.id)
                available = artifacts_ok and device_error is None
                error_msg = artifact_error or device_error
                model_status = "ready" if available else "unavailable"
            else:
                available = False
                error_msg = None
                model_status = "pending"

            items.append(
                {
                    "id": entry.id,
                    "display_name": entry.display_name,
                    "owner": entry.owner,
                    "type": entry.model_type,
                    "pretrained_name": entry.pretrained_name,
                    "enabled": is_enabled,
                    "available": available,
                    "loaded": loaded_id == entry.id,
                    "max_length": self.settings.get_model_max_length(entry.id),
                    "status": model_status,
                    "error": error_msg,
                }
            )

        return {
            "default_model_id": self.settings.default_model_id,
            "device": device,
            "loaded_models": loaded_models,
            "models": items,
        }

    @staticmethod
    def _validate_id2label(raw_id2label: dict[Any, Any], display_name: str) -> dict[int, str]:
        normalized: dict[int, str] = {}
        for key, value in raw_id2label.items():
            try:
                int_key = int(key)
            except (TypeError, ValueError) as exc:
                raise ModelLoadError(
                    f"Invalid label ID '{key}' in local {display_name} config.json."
                ) from exc
            normalized[int_key] = str(value).strip().lower()

        if normalized != EXPECTED_ID2LABEL:
            raise ModelLoadError(
                f"Local {display_name} config.json has an unexpected id2label mapping "
                f"({normalized}); expected {EXPECTED_ID2LABEL}."
            )
        return normalized

    def _unload_locked(self) -> None:
        """Release currently loaded model/tokenizer while holding self._lock."""
        if self._loaded is None:
            return
        used_cuda = self._loaded.device == "cuda"
        self._loaded.model = None
        self._loaded.tokenizer = None
        self._loaded = None
        gc.collect()
        if used_cuda and torch.cuda.is_available():
            torch.cuda.empty_cache()

    def get_or_load(self, model_id: str | None = None) -> tuple[LoadedModelBundle, float]:
        """Return cached model bundle or switch/load it lazily strictly from local files."""
        target_id = self.validate_model_id(model_id)

        with self._lock:
            if self._loaded is not None and self._loaded.model_id == target_id:
                return self._loaded, 0.0

            entry = self.get_registry_entry(target_id)
            available, artifact_error = self.check_local_artifacts(target_id)
            if not available:
                raise ModelNotAvailableError(
                    artifact_error or f"Local {entry.display_name} artifacts are not available."
                )

            device = self.resolve_device()
            enforce_offline_env(self.settings)

            # Safe 4 GB VRAM model switching: unload any currently resident model first.
            if self._loaded is not None:
                self._unload_locked()

            # Import Transformers lazily after offline environment flags are established.
            from transformers import AutoModelForSequenceClassification, AutoTokenizer

            local_dir = entry.local_path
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
                id2label = self._validate_id2label(
                    getattr(model.config, "id2label", {}),
                    display_name=entry.display_name,
                )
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
                    f"Failed to load local {entry.display_name} artifacts from '{local_dir}': {exc}"
                ) from exc

            if device == "cuda" and torch.cuda.is_available():
                torch.cuda.synchronize()
            load_time_ms = round((time.perf_counter() - load_start) * 1000.0, 2)

            self._loaded = LoadedModelBundle(
                model_id=entry.id,
                display_name=entry.display_name,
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
            self._unload_locked()


# Backward-compatible alias for existing imports.
DistilBertModelManager = LocalModelManager
