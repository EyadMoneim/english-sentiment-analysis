"""Static and configuration verification tests for Abdelrahman's RoBERTa-base notebook."""

from __future__ import annotations

import ast
import json
from pathlib import Path

import pytest

PROJECT_ROOT = Path(__file__).resolve().parents[2]
NOTEBOOK_PATH = PROJECT_ROOT / "notebooks" / "models" / "roberta_base_abdelrahman.ipynb"


def _load_notebook() -> dict:
    assert NOTEBOOK_PATH.is_file(), f"Notebook missing: {NOTEBOOK_PATH}"
    return json.loads(NOTEBOOK_PATH.read_text(encoding="utf-8"))


def _all_text(nb: dict) -> str:
    return "\n".join("".join(cell.get("source", [])) for cell in nb.get("cells", []))


def _all_code(nb: dict) -> str:
    return "\n\n".join(
        "".join(cell.get("source", []))
        for cell in nb.get("cells", [])
        if cell.get("cell_type") == "code"
    )


def test_roberta_notebook_valid_json_and_nbformat() -> None:
    nb = _load_notebook()
    assert nb.get("nbformat") == 4
    assert isinstance(nb.get("cells"), list)
    assert len(nb["cells"]) >= 20


def test_roberta_notebook_all_code_cells_valid_python_syntax() -> None:
    nb = _load_notebook()
    code_cells = [c for c in nb["cells"] if c.get("cell_type") == "code"]
    assert len(code_cells) >= 12
    for idx, cell in enumerate(code_cells):
        source = "".join(cell.get("source", []))
        ast.parse(source, filename=f"{NOTEBOOK_PATH.name}#code-cell-{idx}")


def test_roberta_notebook_has_no_colab_references() -> None:
    nb = _load_notebook()
    full_text = _all_text(nb).lower()
    forbidden = [
        "google.colab",
        "drive.mount",
        "/content",
        "mydrive",
        "colab",
    ]
    for token in forbidden:
        assert token not in full_text, f"Forbidden Colab reference found: '{token}'"


def test_roberta_notebook_exact_config_and_label_mappings() -> None:
    nb = _load_notebook()
    config_cells = [
        "".join(c.get("source", []))
        for c in nb["cells"]
        if c.get("id") == "sec-04-config-code"
    ]
    assert len(config_cells) == 1, "Expected sec-04-config-code cell."

    # Execute only the config dict literals by parsing AST assignments cleanly.
    tree = ast.parse(config_cells[0])
    assignments = {}
    for node in tree.body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
            name = node.targets[0].id
            if name in {"LABEL2ID", "ID2LABEL"}:
                assignments[name] = ast.literal_eval(node.value)
            elif name == "CONFIG" and isinstance(node.value, ast.Dict):
                cfg = {}
                for k_node, v_node in zip(node.value.keys, node.value.values):
                    key = ast.literal_eval(k_node)
                    try:
                        cfg[key] = ast.literal_eval(v_node)
                    except ValueError:
                        # Skip runtime expressions like torch.cuda.is_available()
                        cfg[key] = "<runtime>"
                assignments[name] = cfg

    assert assignments["LABEL2ID"] == {"negative": 0, "positive": 1}
    assert assignments["ID2LABEL"] == {0: "negative", 1: "positive"}

    cfg = assignments["CONFIG"]
    assert cfg["model_id"] == "roberta-base"
    assert cfg["owner"] == "Abdelrahman"
    assert cfg["pretrained_model_name"] == "roberta-base"
    assert cfg["num_labels"] == 2
    assert cfg["num_epochs"] == 3
    assert cfg["batch_size"] == 1
    assert cfg["gradient_accumulation_steps"] == 3
    assert cfg["eval_batch_size"] == 2
    assert cfg["max_length"] == 128
    assert cfg["learning_rate"] == pytest.approx(2e-5)
    assert cfg["weight_decay"] == pytest.approx(0.01)
    assert cfg["warmup_ratio"] == pytest.approx(0.10)
    assert cfg["max_grad_norm"] == pytest.approx(1.0)
    assert cfg["seed"] == 42
    assert cfg["num_workers"] == 0
    assert cfg["log_every_n_steps"] == 500
    assert cfg["checkpoint_every_n_steps"] == 2000
    assert cfg["selection_metric"] == "f1"
    assert cfg["gradient_checkpointing"] is True
    assert cfg["expected_split_counts"] == {
        "train": 39663,
        "validation": 4957,
        "test": 4958,
    }


def test_roberta_notebook_paths_memory_optimizations_and_full_finetuning() -> None:
    nb = _load_notebook()
    code = _all_code(nb)

    # Required paths & filenames
    assert '"runs" / "roberta-base"' in code
    assert '"models" / "roberta-base"' in code
    assert '"results" / "metrics"' in code
    assert "roberta_base_metrics.json" in code
    assert "roberta_base_training_history.json" in code
    assert "roberta_base_training_history.csv" in code
    assert "latest_training_state.pt" in code
    assert "best_checkpoint" in code
    assert "train.csv" in code and "validation.csv" in code and "test.csv" in code

    # Full fine-tuning & RoBERTa-specific architecture checks
    assert "AutoTokenizer.from_pretrained" in code
    assert "AutoModelForSequenceClassification.from_pretrained" in code
    assert "param.requires_grad = True" in code
    assert "assert frozen_params == 0" in code
    assert 'name.startswith("roberta.")' in code
    assert "safe_serialization" not in code
    assert "peft" not in code.lower()
    assert "lora" not in code.lower()
    assert "bitsandbytes" not in code.lower()

    # 4 GB VRAM optimizations
    assert "model.config.use_cache = False" in code
    assert "activation_checkpointing_enable" in code
    assert "torch.cuda.is_bf16_supported()" in code
    assert "torch.cuda.empty_cache()" in code
    assert "foreach=False" in code
    assert "local_files_only=True" in code
