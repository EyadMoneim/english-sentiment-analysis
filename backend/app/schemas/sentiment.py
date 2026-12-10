"""Pydantic API request and response schemas for local Transformer sentiment prediction."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    """Response model for GET /api/health."""

    status: Literal["ok", "degraded"]
    device: str
    default_model_id: str
    model_available: bool
    model_loaded: bool
    loaded_models: list[str]
    model_error: str | None = None


class ModelInfo(BaseModel):
    """Availability and metadata snapshot for a registered local model."""

    id: str
    display_name: str
    owner: str
    type: str
    pretrained_name: str | None = None
    enabled: bool
    available: bool
    loaded: bool
    max_length: int = Field(..., ge=1)
    status: Literal["ready", "unavailable", "pending"]
    error: str | None = None


class ModelsResponse(BaseModel):
    """Response model for GET /api/models."""

    default_model_id: str
    device: str
    loaded_models: list[str]
    models: list[ModelInfo]


class PredictRequest(BaseModel):
    """Request payload for POST /api/predict."""

    text: str = Field(..., description="English movie review text to classify.")
    model_id: str | None = Field(
        default=None,
        description="Optional model identifier (defaults to 'distilbert').",
    )

    @field_validator("text")
    @classmethod
    def validate_text_non_empty(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Review text must not be empty or whitespace-only.")
        return value


class SentimentProbabilities(BaseModel):
    """Class probability breakdown matching project label mapping (0=negative, 1=positive)."""

    negative: float = Field(..., ge=0.0, le=1.0)
    positive: float = Field(..., ge=0.0, le=1.0)


class PredictResponse(BaseModel):
    """Response payload for POST /api/predict."""

    model_id: str
    model_display_name: str
    label: Literal["negative", "positive"]
    label_id: Literal[0, 1]
    confidence: float = Field(..., ge=0.0, le=1.0)
    probabilities: SentimentProbabilities
    inference_time_ms: float = Field(..., ge=0.0)
    model_load_time_ms: float = Field(..., ge=0.0)
    device: str
    truncated: bool
    token_count: int = Field(..., ge=0)
    max_length: int = Field(..., ge=1)
