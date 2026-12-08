"""Centralized backend settings and model registry helpers."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime settings for the local FastAPI sentiment backend."""

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    models_dir: str = "./models"
    model_registry_path: str = "./config/models_registry.json"

    inference_device: Literal["auto", "cuda", "cpu"] = "auto"
    max_loaded_models: int = Field(default=1, ge=1)
    default_model_id: str = "distilbert"

    hf_hub_offline: int = 1
    transformers_offline: int = 1

    max_review_chars: int = Field(default=10000, ge=1)
    distilbert_max_length: int = Field(default=128, ge=8, le=512)

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated or JSON-array CORS origins."""
        raw = self.cors_origins.strip()
        if not raw:
            return []
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(item).strip() for item in parsed if str(item).strip()]
            except json.JSONDecodeError:
                pass
        return [origin.strip() for origin in raw.split(",") if origin.strip()]

    def resolve_path(self, raw_path: str) -> Path:
        """Resolve a path relative to the repository root when not absolute."""
        candidate = Path(raw_path)
        if candidate.is_absolute():
            return candidate.resolve()
        return (PROJECT_ROOT / candidate).resolve()

    @property
    def models_root(self) -> Path:
        return self.resolve_path(self.models_dir)

    @property
    def registry_file(self) -> Path:
        return self.resolve_path(self.model_registry_path)


@dataclass(frozen=True)
class ModelRegistryEntry:
    """Subset of model metadata loaded from config/models_registry.json."""

    id: str
    display_name: str
    model_type: str
    owner: str
    local_path: Path


def enforce_offline_env(settings: Settings) -> None:
    """Ensure Hugging Face offline environment variables are set before loading."""
    if settings.hf_hub_offline:
        os.environ.setdefault("HF_HUB_OFFLINE", "1")
    if settings.transformers_offline:
        os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")


def _resolve_registry_local_path(settings: Settings, raw_local_path: str) -> Path:
    """Resolve a model's local path from the registry, respecting models_dir overrides."""
    entry_path = Path(raw_local_path)
    if entry_path.is_absolute():
        return entry_path.resolve()

    default_models_root = (PROJECT_ROOT / "models").resolve()
    configured_models_root = settings.models_root

    if configured_models_root != default_models_root and entry_path.parts[:1] == ("models",):
        return (configured_models_root / Path(*entry_path.parts[1:])).resolve()

    return (PROJECT_ROOT / entry_path).resolve()


def load_model_registry_entry(settings: Settings, model_id: str) -> ModelRegistryEntry:
    """Read a model definition from config/models_registry.json without modifying it."""
    registry_path = settings.registry_file
    if not registry_path.is_file():
        raise RuntimeError(f"Model registry file not found at '{registry_path}'.")

    try:
        payload = json.loads(registry_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Failed to read model registry '{registry_path}': {exc}") from exc

    models = payload.get("models")
    if not isinstance(models, list):
        raise RuntimeError(f"Model registry '{registry_path}' is missing a valid 'models' list.")

    for entry in models:
        if isinstance(entry, dict) and entry.get("id") == model_id:
            raw_local_path = entry.get("local_path")
            if not isinstance(raw_local_path, str) or not raw_local_path.strip():
                raise RuntimeError(
                    f"Model '{model_id}' in '{registry_path}' is missing a valid 'local_path'."
                )
            return ModelRegistryEntry(
                id=model_id,
                display_name=str(entry.get("display_name") or model_id),
                model_type=str(entry.get("type") or "transformer"),
                owner=str(entry.get("owner") or ""),
                local_path=_resolve_registry_local_path(settings, raw_local_path),
            )

    raise RuntimeError(f"Model '{model_id}' was not found in '{registry_path}'.")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached default backend settings."""
    return Settings()
