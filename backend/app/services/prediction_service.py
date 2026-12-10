"""Registry-driven local Transformer sentiment prediction service."""

from __future__ import annotations

import html
import re
import time
from typing import Literal, cast

import torch

from app.core.model_manager import LocalModelManager
from app.schemas.sentiment import PredictResponse, SentimentProbabilities

# Standard HTML tags stripped safely without touching '<3' or '< than 30 ...',
# mirroring clean_review_text in notebooks/shared/01_dataset_inspection_and_prep.ipynb.
_HTML_TAG_NAMES = (
    r"a|abbr|b|big|blockquote|br|center|code|del|div|em|font|"
    r"h[1-6]|hr|i|img|ins|li|ol|p|pre|s|small|span|strike|strong|"
    r"sub|sup|table|tbody|td|th|thead|tr|u|ul"
)
SAFE_HTML_TAG_PATTERN = re.compile(
    rf"</?\s*(?:{_HTML_TAG_NAMES})(?:\s+[^<>]*?)?\s*/?>",
    re.IGNORECASE,
)
WHITESPACE_PATTERN = re.compile(r"\s+")


class InvalidReviewInputError(ValueError):
    """Raised when review text fails cleaning or length validation."""


def clean_review_text(text: str) -> str:
    """Apply minimal, model-safe cleaning consistent with shared dataset prep."""
    if not isinstance(text, str):
        raise InvalidReviewInputError("Review text must be a string.")

    cleaned = SAFE_HTML_TAG_PATTERN.sub(" ", text)
    cleaned = html.unescape(cleaned)
    cleaned = WHITESPACE_PATTERN.sub(" ", cleaned)
    return cleaned.strip()


class PredictionService:
    """Runs local offline sentiment inference using LocalModelManager."""

    def __init__(self, model_manager: LocalModelManager) -> None:
        self.model_manager = model_manager

    def predict(self, text: str, model_id: str | None = None) -> PredictResponse:
        """Validate, clean, tokenize, and classify one English movie review."""
        settings = self.model_manager.settings
        target_model_id = self.model_manager.validate_model_id(model_id)

        if not isinstance(text, str) or not text.strip():
            raise InvalidReviewInputError(
                "Review text must not be empty or whitespace-only."
            )

        if len(text) > settings.max_review_chars:
            raise InvalidReviewInputError(
                f"Review text is too long ({len(text):,} characters). "
                f"Maximum allowed length is {settings.max_review_chars:,} characters."
            )

        cleaned_text = clean_review_text(text)
        if not cleaned_text:
            raise InvalidReviewInputError(
                "Review text is empty after removing HTML tags and extra whitespace."
            )

        max_length = settings.get_model_max_length(target_model_id)

        with self.model_manager.lock:
            bundle, model_load_time_ms = self.model_manager.get_or_load(target_model_id)

            inference_start = time.perf_counter()

            # Probe up to max_length + 1 tokens to detect truncation cleanly without
            # exceeding the model's 512-token position limit or triggering long-sequence warnings.
            probe = bundle.tokenizer(
                cleaned_text,
                add_special_tokens=True,
                truncation=True,
                max_length=max_length + 1,
                return_token_type_ids=False,
            )
            truncated = len(probe["input_ids"]) > max_length

            encoded = bundle.tokenizer(
                cleaned_text,
                padding=False,
                truncation=True,
                max_length=max_length,
                return_token_type_ids=False,
                return_tensors="pt",
            )
            # Defensive guard: DistilBERT and RoBERTa do not use token_type_ids.
            encoded.pop("token_type_ids", None)
            token_count = int(encoded["input_ids"].shape[1])

            model_inputs = {k: v.to(bundle.device) for k, v in encoded.items()}
            with torch.inference_mode():
                logits = bundle.model(**model_inputs).logits
                probs_tensor = torch.softmax(logits, dim=-1)[0]
                label_id = int(torch.argmax(probs_tensor, dim=-1).item())
                probs = probs_tensor.detach().cpu().tolist()

            if bundle.device == "cuda" and torch.cuda.is_available():
                torch.cuda.synchronize()
            inference_time_ms = round((time.perf_counter() - inference_start) * 1000.0, 2)

        if len(probs) < 2 or label_id not in bundle.id2label:
            raise RuntimeError("Unexpected model output shape during sentiment inference.")

        neg_prob = round(float(probs[0]), 6)
        pos_prob = round(float(probs[1]), 6)
        label = cast(Literal["negative", "positive"], bundle.id2label[label_id])
        typed_label_id = cast(Literal[0, 1], label_id)
        confidence = round(float(probs[label_id]), 6)

        return PredictResponse(
            model_id=bundle.model_id,
            model_display_name=bundle.display_name,
            label=label,
            label_id=typed_label_id,
            confidence=confidence,
            probabilities=SentimentProbabilities(
                negative=neg_prob,
                positive=pos_prob,
            ),
            inference_time_ms=inference_time_ms,
            model_load_time_ms=model_load_time_ms,
            device=bundle.device,
            truncated=truncated,
            token_count=token_count,
            max_length=max_length,
        )
