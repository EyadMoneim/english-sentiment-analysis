"""Automated offline tests for the local DistilBERT FastAPI backend."""

from __future__ import annotations

import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings
from app.core.model_manager import ModelLoadError
from app.main import create_app


@pytest.fixture()
def isolated_app_client() -> TestClient:
    """Create a fresh app instance for tests that should not keep GPU weights loaded."""
    app = create_app(Settings())
    with TestClient(app) as client:
        yield client


def test_health_reports_availability_without_loading_model(
    isolated_app_client: TestClient,
) -> None:
    response = isolated_app_client.get("/api/health")
    assert response.status_code == 200

    body = response.json()
    assert body["status"] == "ok"
    assert body["default_model_id"] == "distilbert"
    assert body["model_available"] is True
    assert body["model_loaded"] is False
    assert body["loaded_models"] == []
    assert body["model_error"] is None
    assert body["device"] in {"cuda", "cpu"}


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"text": ""},
        {"text": "   \t\n  "},
        {"text": "<br />   <i>  </i>  <p></p>"},
        {"text": "a" * 10001},
    ],
    ids=["missing", "empty", "whitespace-only", "html-only", "overlong"],
)
def test_predict_rejects_invalid_review_inputs(
    isolated_app_client: TestClient,
    payload: dict[str, str],
) -> None:
    response = isolated_app_client.post("/api/predict", json=payload)
    assert response.status_code == 422
    assert "detail" in response.json()
    # Validation failures must not trigger lazy model loading.
    assert isolated_app_client.app.state.model_manager.is_loaded is False


@pytest.mark.parametrize("bad_model_id", ["baseline-tfidf-logreg", "unknown-model", ""])
def test_predict_rejects_unsupported_model_id(
    isolated_app_client: TestClient,
    bad_model_id: str,
) -> None:
    response = isolated_app_client.post(
        "/api/predict",
        json={"text": "A wonderful movie with great acting.", "model_id": bad_model_id},
    )
    assert response.status_code == 400
    assert "distilbert" in response.json()["detail"].lower()
    assert "roberta-base" in response.json()["detail"].lower()
    assert isolated_app_client.app.state.model_manager.is_loaded is False


def test_missing_model_directory_returns_degraded_health_and_503(tmp_path: Path) -> None:
    missing_models_dir = tmp_path / "missing_models"
    app = create_app(Settings(models_dir=str(missing_models_dir)))

    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        health_body = health.json()
        assert health_body["status"] == "degraded"
        assert health_body["model_available"] is False
        assert health_body["model_loaded"] is False
        assert health_body["model_error"] is not None

        predict = client.post(
            "/api/predict",
            json={"text": "A truly touching story."},
        )
        assert predict.status_code == 503
        assert "does not exist" in predict.json()["detail"].lower()


def test_incomplete_model_directory_returns_503(tmp_path: Path) -> None:
    partial_dir = tmp_path / "models" / "distilbert"
    partial_dir.mkdir(parents=True)
    (partial_dir / "config.json").write_text("{}", encoding="utf-8")

    app = create_app(Settings(models_dir=str(tmp_path / "models")))
    with TestClient(app) as client:
        predict = client.post(
            "/api/predict",
            json={"text": "Good acting and solid direction."},
        )
        assert predict.status_code == 503
        detail = predict.json()["detail"]
        assert "model.safetensors" in detail
        assert "tokenizer_config.json" in detail


def test_model_load_failure_returns_503_without_stack_trace() -> None:
    app = create_app(Settings())
    with patch.object(
        app.state.model_manager,
        "get_or_load",
        side_effect=ModelLoadError("Simulated corrupt local checkpoint."),
    ):
        with TestClient(app) as client:
            response = client.post(
                "/api/predict",
                json={"text": "Solid movie with memorable dialogue."},
            )
            assert response.status_code == 503
            assert "corrupt local checkpoint" in response.json()["detail"].lower()


@pytest.mark.parametrize(
    "origin",
    [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://english-sentiment-analysis.vercel.app",
    ],
)
def test_cors_allows_configured_local_frontend_origins(
    isolated_app_client: TestClient,
    origin: str,
) -> None:
    preflight = isolated_app_client.options(
        "/api/predict",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == origin


def test_cors_rejects_unconfigured_foreign_origin(
    isolated_app_client: TestClient,
) -> None:
    response = isolated_app_client.get(
        "/api/health",
        headers={"Origin": "https://untrusted.example.com"},
    )
    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_real_local_distilbert_inference_caching_and_truncation() -> None:
    """Exercise the real exported local DistilBERT checkpoint offline end to end."""
    app = create_app(Settings())

    with TestClient(app) as client:
        # 1. Confirm lazy startup state
        initial_health = client.get("/api/health").json()
        assert initial_health["model_available"] is True
        assert initial_health["model_loaded"] is False

        # 2. First prediction: loads local model lazily and classifies positive review
        pos_response = client.post(
            "/api/predict",
            json={
                "text": (
                    "An extraordinary film with brilliant acting, heartfelt writing, "
                    "and unforgettable cinematography.<br /><br />Loved every minute."
                )
            },
        )
        assert pos_response.status_code == 200
        pos_data = pos_response.json()

        assert pos_data["model_id"] == "distilbert"
        assert pos_data["model_display_name"] == "DistilBERT"
        assert pos_data["label"] == "positive"
        assert pos_data["label_id"] == 1
        assert pos_data["confidence"] == pytest.approx(
            pos_data["probabilities"]["positive"], abs=1e-6
        )
        assert (
            pos_data["probabilities"]["negative"] + pos_data["probabilities"]["positive"]
        ) == pytest.approx(1.0, abs=1e-4)
        assert pos_data["inference_time_ms"] > 0.0
        assert pos_data["model_load_time_ms"] > 0.0
        assert pos_data["device"] in {"cuda", "cpu"}
        assert pos_data["truncated"] is False
        assert 0 < pos_data["token_count"] <= pos_data["max_length"] == 128

        # 3. Health now reflects cached model
        loaded_health = client.get("/api/health").json()
        assert loaded_health["model_loaded"] is True
        assert loaded_health["loaded_models"] == ["distilbert"]

        # 4. Second prediction: reuses cached model (load time == 0.0) and classifies negative review
        neg_response = client.post(
            "/api/predict",
            json={
                "text": (
                    "A painfully dull waste of two hours with wooden performances "
                    "and a completely broken plot."
                ),
                "model_id": "distilbert",
            },
        )
        assert neg_response.status_code == 200
        neg_data = neg_response.json()

        assert neg_data["label"] == "negative"
        assert neg_data["label_id"] == 0
        assert neg_data["model_load_time_ms"] == 0.0
        assert (
            neg_data["probabilities"]["negative"] + neg_data["probabilities"]["positive"]
        ) == pytest.approx(1.0, abs=1e-4)
        assert neg_data["inference_time_ms"] > 0.0

        # 5. Long review (>128 tokens) sets truncated=True and caps token_count at 128
        long_review = "This movie was surprisingly engaging and well acted. " * 40
        long_response = client.post("/api/predict", json={"text": long_review})
        assert long_response.status_code == 200
        long_data = long_response.json()

        assert long_data["truncated"] is True
        assert long_data["token_count"] == 128
        assert long_data["max_length"] == 128
        assert long_data["model_load_time_ms"] == 0.0
