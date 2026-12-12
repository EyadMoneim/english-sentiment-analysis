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
    cors_origins: str = (
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "https://english-sentiment-analysis.vercel.app"
    )

    models_dir: str = "./models"
    model_registry_path: str = "./config/models_registry.json"

    inference_device: Literal["auto", "cuda", "cpu"] = "auto"
    max_loaded_models: int = Field(default=1, ge=1)
    default_model_id: str = "distilbert"
    enabled_model_ids: str = "distilbert,roberta-base,electra-small,deberta-v3-small,albert-base-v2,bert-base"

    hf_hub_offline: int = 1
    transformers_offline: int = 1

    max_review_chars: int = Field(default=10000, ge=1)
    default_max_length: int = Field(default=128, ge=8, le=512)
    distilbert_max_length: int = Field(default=128, ge=8, le=512)
    roberta_base_max_length: int = Field(default=128, ge=8, le=512)
    electra_small_max_length: int = Field(default=256, ge=8, le=512)
    deberta_v3_small_max_length: int = Field(default=256, ge=8, le=512)
    albert_base_v2_max_length: int = Field(default=256, ge=8, le=512)
    bert_base_max_length: int = Field(default=256, ge=8, le=512)

    @staticmethod
    def _parse_string_list(raw: str) -> list[str]:
        cleaned = raw.strip()
        if not cleaned:
            return []
        if cleaned.startswith("["):
            try:
                parsed = json.loads(cleaned)
                if isinstance(parsed, list):
                    return [str(item).strip() for item in parsed if str(item).strip()]
            except json.JSONDecodeError:
                pass
        return [item.strip() for item in cleaned.split(",") if item.strip()]

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated or JSON-array CORS origins."""
        return self._parse_string_list(self.cors_origins)

    @property
    def enabled_model_id_list(self) -> list[str]:
        """Return deduplicated enabled local model IDs, ensuring default_model_id is included."""
        parsed = self._parse_string_list(self.enabled_model_ids)
        ordered: list[str] = []
        for model_id in parsed:
            if model_id not in ordered:
                ordered.append(model_id)
        if self.default_model_id and self.default_model_id not in ordered:
            ordered.insert(0, self.default_model_id)
        return ordered

    def get_model_max_length(self, model_id: str) -> int:
        """Return configured maximum token sequence length for a given model ID."""
        if model_id == "distilbert":
            return self.distilbert_max_length
        if model_id == "roberta-base":
            return self.roberta_base_max_length
        if model_id == "electra-small":
            return self.electra_small_max_length
        if model_id == "deberta-v3-small":
            return self.deberta_v3_small_max_length
        if model_id == "albert-base-v2":
            return self.albert_base_v2_max_length
        if model_id == "bert-base":
            return self.bert_base_max_length
        return self.default_max_length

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
    pretrained_name: str | None = None
    notebook_path: str | None = None


def enforce_offline_env(settings: Settings) -> None:
    """Ensure Hugging Face offline environment variables are set before loading."""
    if settings.hf_hub_offline:
        os.environ["HF_HUB_OFFLINE"] = "1"
    if settings.transformers_offline:
        os.environ["TRANSFORMERS_OFFLINE"] = "1"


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


def load_model_registry(settings: Settings) -> list[ModelRegistryEntry]:
    """Read all model definitions from config/models_registry.json without modifying it."""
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

    entries: list[ModelRegistryEntry] = []
    for entry in models:
        if not isinstance(entry, dict):
            continue
        model_id = entry.get("id")
        raw_local_path = entry.get("local_path")
        if not isinstance(model_id, str) or not model_id.strip():
            continue
        if not isinstance(raw_local_path, str) or not raw_local_path.strip():
            raise RuntimeError(
                f"Model '{model_id}' in '{registry_path}' is missing a valid 'local_path'."
            )
        raw_pretrained = entry.get("pretrained_name")
        raw_notebook = entry.get("notebook_path")
        entries.append(
            ModelRegistryEntry(
                id=model_id.strip(),
                display_name=str(entry.get("display_name") or model_id),
                model_type=str(entry.get("type") or "transformer"),
                owner=str(entry.get("owner") or ""),
                local_path=_resolve_registry_local_path(settings, raw_local_path),
                pretrained_name=str(raw_pretrained) if raw_pretrained is not None else None,
                notebook_path=str(raw_notebook) if raw_notebook is not None else None,
            )
        )

    return entries


def load_model_registry_entry(settings: Settings, model_id: str) -> ModelRegistryEntry:
    """Read a single model definition from config/models_registry.json without modifying it."""
    for entry in load_model_registry(settings):
        if entry.id == model_id:
            return entry
    raise RuntimeError(f"Model '{model_id}' was not found in '{settings.registry_file}'.")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached default backend settings."""
    return Settings()
