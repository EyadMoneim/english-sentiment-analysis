"""Automated offline tests for RoBERTa-base integration, /api/models, and VRAM-safe model switching."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from unittest.mock import patch

import pytest
import torch
from fastapi.testclient import TestClient
from tokenizers import Tokenizer
from tokenizers.models import WordLevel
from tokenizers.pre_tokenizers import Whitespace
from transformers import (
    PreTrainedTokenizerFast,
    RobertaConfig,
    RobertaForSequenceClassification,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings
from app.main import create_app


def _create_tiny_local_roberta_export(target_dir: Path) -> Path:
    """Create a real, self-contained local RobertaForSequenceClassification + tokenizer export offline."""
    target_dir.mkdir(parents=True, exist_ok=True)

    vocab = {
        "<pad>": 0,
        "<s>": 1,
        "</s>": 2,
        "<unk>": 3,
        "this": 4,
        "movie": 5,
        "was": 6,
        "excellent": 7,
        "terrible": 8,
        "film": 9,
        "great": 10,
        "acting": 11,
        "bad": 12,
        "plot": 13,
    }
    raw_tokenizer = Tokenizer(WordLevel(vocab=vocab, unk_token="<unk>"))
    raw_tokenizer.pre_tokenizer = Whitespace()
    fast_tokenizer = PreTrainedTokenizerFast(
        tokenizer_object=raw_tokenizer,
        bos_token="<s>",
        eos_token="</s>",
        unk_token="<unk>",
        pad_token="<pad>",
    )
    fast_tokenizer.save_pretrained(target_dir)

    cfg = RobertaConfig(
        vocab_size=len(vocab),
        hidden_size=32,
        num_hidden_layers=2,
        num_attention_heads=2,
        intermediate_size=64,
        max_position_embeddings=256,
        pad_token_id=0,
        bos_token_id=1,
        eos_token_id=2,
        num_labels=2,
        id2label={0: "negative", 1: "positive"},
        label2id={"negative": 0, "positive": 1},
    )
    torch.manual_seed(42)
    model = RobertaForSequenceClassification(cfg)
    model.save_pretrained(target_dir)
    return target_dir


def test_models_endpoint_reports_registry_availability_without_loading_weights() -> None:
    app = create_app(Settings())
    with TestClient(app) as client:
        response = client.get("/api/models")
        assert response.status_code == 200
        body = response.json()

        assert body["default_model_id"] == "distilbert"
        assert body["loaded_models"] == []
        assert app.state.model_manager.is_loaded is False

        by_id = {m["id"]: m for m in body["models"]}
        assert "distilbert" in by_id
        assert "roberta-base" in by_id
        assert "bert-base" in by_id

        assert by_id["distilbert"]["owner"] == "Eyad"
        assert by_id["distilbert"]["enabled"] is True
        assert by_id["distilbert"]["available"] is True
        assert by_id["distilbert"]["status"] == "ready"
        assert by_id["distilbert"]["loaded"] is False

        assert by_id["roberta-base"]["owner"] == "Abdelrahman"
        assert by_id["roberta-base"]["enabled"] is True
        assert by_id["roberta-base"]["loaded"] is False
        # Availability reflects actual filesystem state (models/roberta-base)
        roberta_dir = app.state.model_manager.get_registry_entry("roberta-base").local_path
        has_weights = (roberta_dir / "model.safetensors").is_file() or (
            roberta_dir / "pytorch_model.bin"
        ).is_file()
        assert by_id["roberta-base"]["available"] is has_weights
        assert by_id["roberta-base"]["status"] == ("ready" if has_weights else "unavailable")

        # Enabled transformer models reflect enabled=True and actual filesystem state
        for enabled_id in ("bert-base", "electra-small", "albert-base-v2", "deberta-v3-small"):
            assert by_id[enabled_id]["enabled"] is True
            assert by_id[enabled_id]["loaded"] is False
            model_dir = app.state.model_manager.get_registry_entry(enabled_id).local_path
            model_has_weights = (model_dir / "model.safetensors").is_file() or (
                model_dir / "pytorch_model.bin"
            ).is_file()
            assert by_id[enabled_id]["available"] is model_has_weights
            assert by_id[enabled_id]["status"] == (
                "ready" if model_has_weights else "unavailable"
            )

        # Classical baseline remains pending in the Transformer backend
        assert by_id["baseline-tfidf-logreg"]["enabled"] is False
        assert by_id["baseline-tfidf-logreg"]["available"] is False
        assert by_id["baseline-tfidf-logreg"]["status"] == "pending"


def test_missing_roberta_checkpoint_returns_503_without_breaking_health(tmp_path: Path) -> None:
    # Provide distilbert stub files? Or use a temp models dir with only empty roberta-base dir
    models_root = tmp_path / "models"
    (models_root / "roberta-base").mkdir(parents=True)
    # Create a tiny valid distilbert dir so health remains ok while roberta-base is missing
    _create_tiny_local_roberta_export(models_root / "distilbert")

    app = create_app(Settings(models_dir=str(models_root), inference_device="cpu"))
    with TestClient(app) as client:
        health = client.get("/api/health").json()
        assert health["status"] == "ok"
        assert health["model_available"] is True

        models_body = client.get("/api/models").json()
        by_id = {m["id"]: m for m in models_body["models"]}
        assert by_id["distilbert"]["available"] is True
        assert by_id["roberta-base"]["available"] is False
        assert by_id["roberta-base"]["status"] == "unavailable"
        assert by_id["roberta-base"]["error"] is not None

        predict = client.post(
            "/api/predict",
            json={"text": "This movie was excellent.", "model_id": "roberta-base"},
        )
        assert predict.status_code == 503
        assert "missing required artifact" in predict.json()["detail"].lower()


def test_corrupt_roberta_config_returns_503(tmp_path: Path) -> None:
    models_root = tmp_path / "models"
    roberta_dir = models_root / "roberta-base"
    roberta_dir.mkdir(parents=True)
    (roberta_dir / "config.json").write_text("{corrupt json", encoding="utf-8")
    (roberta_dir / "model.safetensors").write_bytes(b"placeholder")
    (roberta_dir / "tokenizer_config.json").write_text("{}", encoding="utf-8")
    (roberta_dir / "tokenizer.json").write_text("{}", encoding="utf-8")

    app = create_app(Settings(models_dir=str(models_root), inference_device="cpu"))
    with TestClient(app) as client:
        response = client.post(
            "/api/predict",
            json={"text": "This movie was excellent.", "model_id": "roberta-base"},
        )
        assert response.status_code == 503
        assert "corrupt" in response.json()["detail"].lower()


def test_local_roberta_offline_inference_caching_and_truncation(tmp_path: Path) -> None:
    models_root = tmp_path / "models"
    _create_tiny_local_roberta_export(models_root / "roberta-base")

    app = create_app(Settings(models_dir=str(models_root)))
    with TestClient(app) as client:
        # Offline flags must be enforced
        assert os.environ.get("HF_HUB_OFFLINE") == "1"
        assert os.environ.get("TRANSFORMERS_OFFLINE") == "1"

        models_before = {m["id"]: m for m in client.get("/api/models").json()["models"]}
        assert models_before["roberta-base"]["available"] is True
        assert models_before["roberta-base"]["status"] == "ready"
        assert models_before["roberta-base"]["loaded"] is False

        # Cold prediction on roberta-base
        r1 = client.post(
            "/api/predict",
            json={"text": "this movie was excellent great acting", "model_id": "roberta-base"},
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["model_id"] == "roberta-base"
        assert d1["model_display_name"] == "RoBERTa-base"
        assert d1["label"] in {"negative", "positive"}
        assert d1["label_id"] == (1 if d1["label"] == "positive" else 0)
        assert (d1["probabilities"]["negative"] + d1["probabilities"]["positive"]) == pytest.approx(
            1.0, abs=1e-4
        )
        assert d1["confidence"] == pytest.approx(d1["probabilities"][d1["label"]], abs=1e-6)
        assert d1["inference_time_ms"] > 0.0
        assert d1["model_load_time_ms"] > 0.0
        assert d1["device"] in {"cuda", "cpu"}
        assert d1["truncated"] is False
        assert 0 < d1["token_count"] <= d1["max_length"] == 128

        # Models endpoint now reflects loaded state
        models_after = {m["id"]: m for m in client.get("/api/models").json()["models"]}
        assert models_after["roberta-base"]["loaded"] is True

        # Warm prediction reuses cached model
        r2 = client.post(
            "/api/predict",
            json={"text": "terrible film bad plot", "model_id": "roberta-base"},
        )
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["model_id"] == "roberta-base"
        assert d2["model_load_time_ms"] == 0.0
        assert d2["inference_time_ms"] > 0.0

        # Long review (>128 tokens) triggers truncation metadata
        long_text = "this movie was excellent " * 45
        r3 = client.post(
            "/api/predict",
            json={"text": long_text, "model_id": "roberta-base"},
        )
        assert r3.status_code == 200
        d3 = r3.json()
        assert d3["truncated"] is True
        assert d3["token_count"] == 128
        assert d3["max_length"] == 128
        assert d3["model_load_time_ms"] == 0.0


def test_single_slot_model_switching_unloads_previous_model_and_clears_cuda_cache(
    tmp_path: Path,
) -> None:
    models_root = tmp_path / "models"
    _create_tiny_local_roberta_export(models_root / "distilbert")
    _create_tiny_local_roberta_export(models_root / "roberta-base")

    app = create_app(Settings(models_dir=str(models_root)))
    with TestClient(app) as client:
        # 1. Load distilbert first
        res_distil = client.post(
            "/api/predict",
            json={"text": "this movie was excellent", "model_id": "distilbert"},
        )
        assert res_distil.status_code == 200
        assert res_distil.json()["model_id"] == "distilbert"
        assert res_distil.json()["model_load_time_ms"] > 0.0
        assert client.get("/api/health").json()["loaded_models"] == ["distilbert"]

        # 2. Switch to roberta-base -> must unload distilbert, run gc, and clear CUDA cache
        with (
            patch("app.core.model_manager.gc.collect", wraps=__import__("gc").collect) as mock_gc,
            patch(
                "app.core.model_manager.torch.cuda.empty_cache",
                wraps=torch.cuda.empty_cache,
            ) as mock_empty_cache,
        ):
            res_roberta = client.post(
                "/api/predict",
                json={"text": "this movie was excellent", "model_id": "roberta-base"},
            )
            assert res_roberta.status_code == 200
            d_rob = res_roberta.json()
            assert d_rob["model_id"] == "roberta-base"
            assert d_rob["model_load_time_ms"] > 0.0
            assert mock_gc.call_count >= 1
            if torch.cuda.is_available() and d_rob["device"] == "cuda":
                assert mock_empty_cache.call_count >= 1

        # Only roberta-base is resident
        health = client.get("/api/health").json()
        assert health["loaded_models"] == ["roberta-base"]
        models_state = {m["id"]: m for m in client.get("/api/models").json()["models"]}
        assert models_state["roberta-base"]["loaded"] is True
        assert models_state["distilbert"]["loaded"] is False

        # 3. Switch back to distilbert -> must reload (model_load_time_ms > 0) and evict roberta-base
        res_distil_again = client.post(
            "/api/predict",
            json={"text": "terrible film bad plot", "model_id": "distilbert"},
        )
        assert res_distil_again.status_code == 200
        assert res_distil_again.json()["model_id"] == "distilbert"
        assert res_distil_again.json()["model_load_time_ms"] > 0.0
        assert client.get("/api/health").json()["loaded_models"] == ["distilbert"]
