# Future ML Experiments (`ml/experiments/`)

This directory is reserved for optional follow-up experiments after the core 6-model benchmark is complete, such as:

- **Post-training quantization** (e.g., PyTorch dynamic INT8 quantization or 4-bit/8-bit loading) to compare inference speed, memory footprint, and accuracy trade-offs on Windows.
- **Parameter-efficient fine-tuning (LoRA / PEFT)** adapters to measure fine-tuning efficiency versus full fine-tuning.

Any experimental checkpoint metadata can be registered using the optional `quantization` and `adapter_path` fields in `config/models_registry.json`.
