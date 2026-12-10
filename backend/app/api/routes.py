"""REST API routes for local Transformer sentiment prediction."""

from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Request, status

from app.core.model_manager import (
    LocalModelManager,
    ModelLoadError,
    ModelNotAvailableError,
    UnsupportedModelError,
)
from app.schemas.sentiment import (
    HealthResponse,
    ModelsResponse,
    PredictRequest,
    PredictResponse,
)
from app.services.prediction_service import InvalidReviewInputError, PredictionService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["sentiment"])


def _get_model_manager(request: Request) -> LocalModelManager:
    return request.app.state.model_manager


def _get_prediction_service(request: Request) -> PredictionService:
    return request.app.state.prediction_service


@router.get("/health", response_model=HealthResponse)
def health_check(request: Request) -> HealthResponse:
    """Return backend liveness, device, and default model availability without loading weights."""
    model_manager = _get_model_manager(request)
    snapshot = model_manager.get_health_snapshot()
    return HealthResponse(**snapshot)


@router.get("/models", response_model=ModelsResponse)
def list_models(request: Request) -> ModelsResponse:
    """Return registry metadata, local artifact availability, and load state without loading weights."""
    model_manager = _get_model_manager(request)
    snapshot = model_manager.get_models_snapshot()
    return ModelsResponse(**snapshot)


@router.post("/predict", response_model=PredictResponse)
def predict_sentiment(payload: PredictRequest, request: Request) -> PredictResponse:
    """Predict sentiment for a single English movie review using the selected local Transformer."""
    prediction_service = _get_prediction_service(request)
    try:
        return prediction_service.predict(
            text=payload.text,
            model_id=payload.model_id,
        )
    except UnsupportedModelError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except InvalidReviewInputError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    except (ModelNotAvailableError, ModelLoadError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected error during sentiment prediction.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal error occurred while generating the sentiment prediction.",
        ) from exc
