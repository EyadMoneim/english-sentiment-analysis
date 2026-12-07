"""Structural placeholder for Pydantic API request and response schemas.

Planned schemas:
- ModelInfo / ModelsListResponse (id, display_name, owner, type, availability, loaded state)
- PredictRequest / PredictResponse (model_id, review text, predicted label, confidence, probabilities, latency)
- CompareRequest / CompareResponse (review text, optional model subset, per-model predictions, summary)
- HealthResponse (status, device, currently loaded models)
"""
