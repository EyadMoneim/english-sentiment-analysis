"""FastAPI application entry point for local Transformer sentiment prediction.........---..................................."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as sentiment_router
from app.config import Settings, enforce_offline_env, get_settings
from app.core.model_manager import LocalModelManager
from app.services.prediction_service import PredictionService


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the local FastAPI application without preloading Models"""
    resolved_settings = settings or get_settings()
    enforce_offline_env(resolved_settings)

    model_manager = LocalModelManager(resolved_settings)
    prediction_service = PredictionService(model_manager)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            model_manager.unload()

    application = FastAPI(
        title="English Sentiment Analysis API (Local Transformers)",
        version="0.2.0",
        lifespan=lifespan,
    )

    application.state.settings = resolved_settings
    application.state.model_manager = model_manager
    application.state.prediction_service = prediction_service

    allowed_origins = list(
        dict.fromkeys(
            [
                *resolved_settings.cors_origin_list,
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "https://english-sentiment-analysis.vercel.app",
            ]
        )
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    application.include_router(sentiment_router)
    return application


app = create_app()
