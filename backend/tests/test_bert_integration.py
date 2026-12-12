"""Automated offline tests for Sara's BERT Base integration and multi-model regression."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings
from app.main import create_app


def test_models_endpoint_reports_bert_base_ready_without_loading_weights() -> None:
    app = create_app(Settings())
    with TestClient(app) as client:
        response = client.get("/api/models")
        assert response.status_code == 200
        body = response.json()

        assert body["default_model_id"] == "distilbert"
        assert body["loaded_models"] == []
        assert app.state.model_manager.is_loaded is False

        by_id = {m["id"]: m for m in body["models"]}
        assert "bert-base" in by_id

        bert = by_id["bert-base"]
        assert bert["display_name"] == "BERT Base"
        assert bert["owner"] == "Sara"
        assert bert["type"] == "transformer"
        assert bert["pretrained_name"] == "bert-base-uncased"
        assert bert["enabled"] is True
        assert bert["available"] is True
        assert bert["loaded"] is False
        assert bert["max_length"] == 256
        assert bert["status"] == "ready"
        assert bert["error"] is None


def test_missing_bert_base_checkpoint_returns_unavailable_and_503(tmp_path: Path) -> None:
    models_root = tmp_path / "models"
    (models_root / "bert-base").mkdir(parents=True)

    app = create_app(Settings(models_dir=str(models_root), inference_device="cpu"))
    with TestClient(app) as client:
        by_id = {m["id"]: m for m in client.get("/api/models").json()["models"]}
        assert by_id["bert-base"]["enabled"] is True
        assert by_id["bert-base"]["available"] is False
        assert by_id["bert-base"]["status"] == "unavailable"
        assert by_id["bert-base"]["error"] is not None

        predict = client.post(
            "/api/predict",
            json={"text": "An unforgettable cinematic masterpiece.", "model_id": "bert-base"},
        )
        assert predict.status_code == 503
        assert "missing required artifact" in predict.json()["detail"].lower()


def test_real_local_bert_base_offline_predictions_caching_and_truncation() -> None:
    """Exercise Sara's exported local BERT Base checkpoint offline end to end."""
    app = create_app(Settings())
    with TestClient(app) as client:
        assert os.environ.get("HF_HUB_OFFLINE") == "1"
        assert os.environ.get("TRANSFORMERS_OFFLINE") == "1"

        # 1. Positive English movie review (cold load)
        pos_res = client.post(
            "/api/predict",
            json={
                "text": (
                    "An extraordinary film with brilliant acting, heartfelt writing, "
                    "and unforgettable cinematography. Loved every single minute!"
                ),
                "model_id": "bert-base",
            },
        )
        assert pos_res.status_code == 200
        pos_data = pos_res.json()

        assert pos_data["model_id"] == "bert-base"
        assert pos_data["model_display_name"] == "BERT Base"
        assert pos_data["label"] == "positive"
        assert pos_data["label_id"] == 1
        assert pos_data["confidence"] == pytest.approx(
            pos_data["probabilities"]["positive"], abs=1e-6
        )
        assert (
            pos_data["probabilities"]["negative"] + pos_data["probabilities"]["positive"]
        ) == pytest.approx(1.0, abs=1e-4)
        assert pos_data["model_load_time_ms"] > 0.0
        assert pos_data["inference_time_ms"] > 0.0
        assert pos_data["truncated"] is False
        assert 0 < pos_data["token_count"] <= pos_data["max_length"] == 256

        # 2. Negative English movie review (warm cached call)
        neg_res = client.post(
            "/api/predict",
            json={
                "text": (
                    "A painfully dull waste of two hours with wooden performances, "
                    "horrible pacing, and a completely broken plot."
                ),
                "model_id": "bert-base",
            },
        )
        assert neg_res.status_code == 200
        neg_data = neg_res.json()

        assert neg_data["model_id"] == "bert-base"
        assert neg_data["label"] == "negative"
        assert neg_data["label_id"] == 0
        assert neg_data["model_load_time_ms"] == 0.0
        assert (
            neg_data["probabilities"]["negative"] + neg_data["probabilities"]["positive"]
        ) == pytest.approx(1.0, abs=1e-4)
        assert neg_data["truncated"] is False
        assert 0 < neg_data["token_count"] <= 256

        # 3. Short review
        short_res = client.post(
            "/api/predict",
            json={"text": "Brilliant!", "model_id": "bert-base"},
        )
        assert short_res.status_code == 200
        short_data = short_res.json()

        assert short_data["label"] == "positive"
        assert short_data["label_id"] == 1
        assert short_data["model_load_time_ms"] == 0.0
        assert short_data["truncated"] is False
        assert 0 < short_data["token_count"] < 20
        assert (
            short_data["probabilities"]["negative"] + short_data["probabilities"]["positive"]
        ) == pytest.approx(1.0, abs=1e-4)

        # 4. Long review (>256 tokens) triggers truncation at max_length=256
        long_review = (
            "This movie had genuinely compelling characters, thoughtful dialogue, "
            "and strong direction throughout the entire runtime. "
        ) * 25
        long_res = client.post(
            "/api/predict",
            json={"text": long_review, "model_id": "bert-base"},
        )
        assert long_res.status_code == 200
        long_data = long_res.json()

        assert long_data["label"] in {"negative", "positive"}
        assert long_data["label_id"] == (1 if long_data["label"] == "positive" else 0)
        assert long_data["truncated"] is True
        assert long_data["token_count"] == 256
        assert long_data["max_length"] == 256
        assert long_data["model_load_time_ms"] == 0.0
        assert (
            long_data["probabilities"]["negative"] + long_data["probabilities"]["positive"]
        ) == pytest.approx(1.0, abs=1e-4)


def test_all_six_local_models_regression_and_distilbert_default() -> None:
    """Confirm all 6 integrated transformer models predict cleanly and DistilBERT stays default."""
    app = create_app(Settings())
    expected_models = [
        ("distilbert", 128),
        ("roberta-base", 128),
        ("electra-small", 256),
        ("deberta-v3-small", 256),
        ("albert-base-v2", 256),
        ("bert-base", 256),
    ]

    with TestClient(app) as client:
        # Default model when model_id is omitted must remain DistilBERT
        default_res = client.post(
            "/api/predict",
            json={"text": "A wonderful film with heartwarming performances."},
        )
        assert default_res.status_code == 200
        assert default_res.json()["model_id"] == "distilbert"

        for model_id, expected_max_len in expected_models:
            pos = client.post(
                "/api/predict",
                json={
                    "text": "An extraordinary movie with brilliant acting and great storytelling.",
                    "model_id": model_id,
                },
            )
            assert pos.status_code == 200, f"{model_id} positive failed: {pos.text}"
            pos_data = pos.json()
            assert pos_data["model_id"] == model_id
            assert pos_data["label"] == "positive"
            assert pos_data["label_id"] == 1
            assert pos_data["max_length"] == expected_max_len
            assert (
                pos_data["probabilities"]["negative"] + pos_data["probabilities"]["positive"]
            ) == pytest.approx(1.0, abs=1e-4)

            neg = client.post(
                "/api/predict",
                json={
                    "text": "A terrible, boring movie with awful acting and a miserable plot.",
                    "model_id": model_id,
                },
            )
            assert neg.status_code == 200, f"{model_id} negative failed: {neg.text}"
            neg_data = neg.json()
            assert neg_data["model_id"] == model_id
            assert neg_data["label"] == "negative"
            assert neg_data["label_id"] == 0
            assert (
                neg_data["probabilities"]["negative"] + neg_data["probabilities"]["positive"]
            ) == pytest.approx(1.0, abs=1e-4)
