export interface DeveloperContribution {
  id: string;
  title: string;
  category: string;
  description: string;
  evidence: string;
}

export interface OrbitContributionNode {
  id: string;
  label: string;
  category: string;
  description: string;
  metric?: string;
  /** Angle in degrees around the central profile orb (0 = right, 90 = bottom). */
  angleDeg: number;
  /** Normalized radial distance factor (0.85–1.05). */
  radiusScale: number;
}

export interface DeveloperExternalLink {
  label: 'GitHub' | 'LinkedIn' | 'Portfolio';
  url: string;
  handle: string;
}

export interface DeveloperOrbitConfig {
  /** Which concentric orbit ring the developer sits on (0 = inner, 1 = middle, 2 = outer). */
  ring: 0 | 1 | 2;
  /** Normalized horizontal semi-axis relative to stage base radius. */
  radiusX: number;
  /** Normalized vertical semi-axis relative to stage base radius. */
  radiusY: number;
  /** Slight orbital plane inclination in radians for organic 3D feel. */
  tiltRad: number;
  /** Angular velocity in radians per second (subtle differences across orbs). */
  speedRad: number;
  /** Initial orbital angle in radians so orbs start well-balanced. */
  initialAngleRad: number;
  /** Subtle luminous hue offset within Sentiment Studio's purple spectrum. */
  glowHue: string;
  /** Secondary specular accent tint. */
  rimTint: string;
}

export interface DeveloperProfile {
  id: string;
  initial: string;
  photoUrl?: string;
  isTa?: boolean;
  shortName: string;
  fullName: string;
  role: string;
  modelId: string;
  modelName: string;
  modelSummary: string;
  intro: string;
  expertise: readonly string[];
  contributions: readonly DeveloperContribution[];
  orbitNodes: readonly OrbitContributionNode[];
  technologies: readonly string[];
  links: readonly DeveloperExternalLink[];
  orbit: DeveloperOrbitConfig;
}

/**
 * Verified developer profiles compiled strictly from repository artifacts:
 * - `config/models_registry.json`, `README.md`, `english_sentiment_analysis_team_execution_handbook.pdf`
 * - `results/metrics/distilbert_metrics.json`, `results/metrics/roberta_base_metrics.json`
 * - `models/bert-base/best_model_meta.json`, executed notebooks in `notebooks/models/`
 * - Git commit history (`git log --all`)
 *
 * No names, metrics, roles, contributions, or external links are fabricated.
 */
export const DEVELOPER_PROFILES: readonly DeveloperProfile[] = [
  {
    id: 'eyad',
    initial: 'E',
    photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzLQrV1iT6NyOw3KncvUAzSM9sq0CW7hZHprk2',
    shortName: 'Eyad',
    fullName: 'Eyad Moneim',
    role: 'Team Lead · Full-Stack & ML Integration',
    modelId: 'distilbert',
    modelName: 'DistilBERT',
    modelSummary: '89.51% Acc · 89.60% F1 · 4.30 ms/review',
    intro:
      'Led Sentiment Studio end-to-end—authoring the shared leakage-safe IMDB dataset pipeline, building the offline FastAPI inference backend and React/TypeScript interface, integrating all team checkpoints, and fine-tuning DistilBERT locally on CUDA.',
    expertise: [
      'Team Leadership',
      'Full-Stack Development',
      'Frontend Engineering',
      'Backend Development',
      'Model Integration',
      'NLP Fine-Tuning',
    ],
    contributions: [
      {
        id: 'eyad-frontend',
        title: 'Frontend Architecture & Design System',
        category: 'Frontend Engineering',
        description:
          'Built Sentiment Studio in React, TypeScript, and Vite with a dual-theme CSS design system, bottom PromptDock, ThinkingStage orb, MagicBento result views, and local session comparison charts.',
        evidence: 'frontend/src/App.tsx · styles.css · EvilCharts',
      },
      {
        id: 'eyad-backend',
        title: 'Offline FastAPI Inference Engine',
        category: 'Backend Development',
        description:
          'Implemented the local FastAPI API, registry-driven ModelManager with VRAM-safe single-slot lazy loading, Pydantic schemas, and automated pytest integration suites.',
        evidence: 'backend/app/core/model_manager.py · routes.py',
      },
      {
        id: 'eyad-distilbert',
        title: 'DistilBERT Full Fine-Tuning',
        category: 'Machine Learning',
        description:
          'Fine-tuned distilbert-base-uncased locally with BF16 mixed precision on RTX 3050 Laptop GPU, reaching 89.51% test accuracy, 89.60% F1, and 4.30 ms average inference latency.',
        evidence: 'notebooks/models/distilbert_eyad.ipynb · 256.1 MB',
      },
      {
        id: 'eyad-data',
        title: 'Shared IMDB Data Preparation & Split',
        category: 'Data Processing',
        description:
          'Authored dataset cleaning, deduplication across 50,000 raw reviews down to 49,578 unique entries, and deterministic stratified 80/10/10 splitting (seed 42) shared by all six models.',
        evidence: '01_dataset_inspection_and_prep · 02_shared_data_split',
      },
    ],
    orbitNodes: [
      {
        id: 'eyad-node-fe',
        label: 'Frontend Architecture',
        category: 'UI & Systems',
        description:
          'Designed the React + TypeScript Sentiment Studio workspace, dual-theme CSS tokens, MagicBento cards, and ECharts comparison visualizations.',
        metric: 'React 18 · TS · CSS3',
        angleDeg: -38,
        radiusScale: 1,
      },
      {
        id: 'eyad-node-be',
        label: 'Backend & Model Manager',
        category: 'FastAPI Runtime',
        description:
          'Engineered the offline FastAPI inference server with lazy checkpoint loading, explicit VRAM cleanup, and multi-model API integration tests.',
        metric: 'FastAPI · CUDA / CPU',
        angleDeg: 32,
        radiusScale: 0.96,
      },
      {
        id: 'eyad-node-ml',
        label: 'DistilBERT Fine-Tuning',
        category: 'Transformer Model',
        description:
          'Trained and exported distilbert-base-uncased locally in BF16 AMP, achieving 89.60% test F1 at 232.5 reviews/sec throughput.',
        metric: '89.60% F1 · 4.30 ms',
        angleDeg: 146,
        radiusScale: 0.98,
      },
      {
        id: 'eyad-node-data',
        label: 'Shared Split Pipeline',
        category: 'Data Integrity',
        description:
          'Deduplicated the 50k IMDB corpus to 49,578 reviews and created the leakage-free 39,663 / 4,957 / 4,958 stratified split used by the entire team.',
        metric: '49,578 Reviews · Seed 42',
        angleDeg: -146,
        radiusScale: 1.02,
      },
    ],
    technologies: [
      'React',
      'TypeScript',
      'Vite',
      'FastAPI',
      'PyTorch',
      'Hugging Face Transformers',
      'ECharts',
      'Motion',
      'pytest',
    ],
    links: [
      {
        label: 'GitHub',
        url: 'https://github.com/EyadMoneim',
        handle: '@EyadMoneim',
      },
    ],
    orbit: {
      ring: 0,
      radiusX: 0.56,
      radiusY: 0.44,
      tiltRad: -0.22,
      speedRad: 0.24,
      initialAngleRad: -0.55,
      glowHue: '139, 92, 246',
      rimTint: '#a78bfa',
    },
  },
  {
    id: 'moatasem',
    initial: 'M',
    photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzcBNqRPZXYhj9erqFImbnx3aoEKvNwVM6dgzH',
    shortName: 'Moatasem',
    fullName: 'Moatasem Mohammed',
    role: 'ML Engineer · DeBERTa-v3-small',
    modelId: 'deberta-v3-small',
    modelName: 'DeBERTa-v3-small',
    modelSummary: '94.76% Acc · 94.79% F1 · Top Suite Accuracy',
    intro:
      'Owned the DeBERTa-v3-small sentiment experiment—full fine-tuning 141.9M disentangled-attention parameters on the shared IMDB split to deliver the highest verified test accuracy and F1 score in Sentiment Studio.',
    expertise: [
      'NLP Fine-Tuning',
      'Transformer Architectures',
      'Model Evaluation',
      'Training Diagnostics',
    ],
    contributions: [
      {
        id: 'moatasem-deberta',
        title: 'DeBERTa-v3-small Full Fine-Tuning',
        category: 'Machine Learning',
        description:
          'Fine-tuned all 141.9M parameters of microsoft/deberta-v3-small with FP16 mixed precision across 3 epochs (9,918 optimizer steps, effective batch size 12, max length 256) on Tesla T4.',
        evidence: 'models/deberta-v3-small/ · 2.78 GB peak VRAM',
      },
      {
        id: 'moatasem-benchmark',
        title: 'Suite-Leading Test Performance',
        category: 'Model Evaluation',
        description:
          'Achieved 94.76% held-out test accuracy, 94.79% positive-class F1, 94.52% precision, and 95.06% recall across 4,958 unseen IMDB reviews.',
        evidence: 'deberta_v3_small_metrics.json · TN 2333 / TP 2365',
      },
      {
        id: 'moatasem-diagnostics',
        title: 'Evaluation Artifacts & Visual Curves',
        category: 'Experiment Analysis',
        description:
          'Generated structured per-class classification reports, confusion matrix visualizations, and training progression curves for team benchmarking.',
        evidence: 'deberta_v3_small_confusion_matrix.png · history.json',
      },
    ],
    orbitNodes: [
      {
        id: 'moatasem-node-model',
        label: 'DeBERTa-v3-small',
        category: 'Disentangled Attention',
        description:
          'Full fine-tuning of 141,896,450 parameters of microsoft/deberta-v3-small using FP16 AMP with zero non-finite steps.',
        metric: '141.9M Params · 3 Epochs',
        angleDeg: -34,
        radiusScale: 1,
      },
      {
        id: 'moatasem-node-score',
        label: 'Highest Test Accuracy',
        category: 'Held-Out Benchmark',
        description:
          'Reached 94.76% accuracy and 94.79% F1 on the 4,958-review test split—leading all six fine-tuned models in the suite.',
        metric: '94.76% Acc · 94.79% F1',
        angleDeg: 36,
        radiusScale: 0.96,
      },
      {
        id: 'moatasem-node-diag',
        label: 'Training Diagnostics',
        category: 'Evaluation Artifacts',
        description:
          'Logged epoch-by-epoch metrics, confusion matrix plots, and per-class precision/recall reports under a strict validation-selection workflow.',
        metric: '95.06% Positive Recall',
        angleDeg: 146,
        radiusScale: 0.98,
      },
      {
        id: 'moatasem-node-export',
        label: 'Offline Checkpoint',
        category: 'Model Handoff',
        description:
          'Exported self-contained safetensors weights and SentencePiece tokenizer for offline local inference in Sentiment Studio.',
        metric: 'models/deberta-v3-small',
        angleDeg: -148,
        radiusScale: 1.02,
      },
    ],
    technologies: [
      'Python',
      'PyTorch',
      'Hugging Face Transformers',
      'DeBERTa-v3',
      'FP16 AMP',
      'Google Colab (T4)',
      'scikit-learn',
    ],
    links: [],
    orbit: {
      ring: 0,
      radiusX: 0.56,
      radiusY: 0.44,
      tiltRad: -0.22,
      speedRad: 0.24,
      initialAngleRad: 2.58,
      glowHue: '147, 102, 249',
      rimTint: '#c4b5fd',
    },
  },
  {
    id: 'hatem',
    initial: 'H',
    photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzJ5NXZani1xwjWVScBZvCYpaq0ug8k9I32GAK',
    shortName: 'Hatem',
    fullName: 'Ahmed Hatem',
    role: 'ML Engineer · ALBERT-base-v2',
    modelId: 'albert-base-v2',
    modelName: 'ALBERT-base-v2',
    modelSummary: '93.63% Acc · 93.65% F1 · 49.0 MB Export',
    intro:
      'Engineered and fine-tuned ALBERT-base-v2—leveraging cross-layer parameter sharing to deliver 93.63% test accuracy in just 49.0 MB, making it the most compact Transformer checkpoint in Sentiment Studio.',
    expertise: [
      'NLP Fine-Tuning',
      'Compact Model Efficiency',
      'Model Evaluation',
      'Artifact Verification',
    ],
    contributions: [
      {
        id: 'hatem-albert',
        title: 'ALBERT-base-v2 Full Fine-Tuning',
        category: 'Machine Learning',
        description:
          'Trained all 11.69M parameter-shared weights of albert-base-v2 over 3 epochs on Google Colab Tesla T4 (max length 256, AdamW, linear warmup, 44.0 min runtime).',
        evidence: 'notebooks/models/albert_base_v2_hatem.ipynb',
      },
      {
        id: 'hatem-compact',
        title: 'Ultra-Compact Offline Export',
        category: 'Model Optimization',
        description:
          'Delivered a 46.7 MB weights-only / 49.0 MB full model-plus-tokenizer bundle—the smallest Transformer footprint in the project—complete with a clean-load verification check.',
        evidence: 'models/albert-base-v2/ · 49.0 MB total',
      },
      {
        id: 'hatem-metrics',
        title: 'Balanced Evaluation & Timing',
        category: 'Benchmarking',
        description:
          'Achieved perfectly balanced 93.65% precision, 93.65% recall, and 93.65% F1 (93.63% accuracy) alongside 18.62 ms median CUDA inference latency.',
        evidence: '93.63% Acc · 18.62 ms median (n=200)',
      },
    ],
    orbitNodes: [
      {
        id: 'hatem-node-model',
        label: 'ALBERT-base-v2',
        category: 'Parameter Sharing',
        description:
          'Full fine-tuning of 11,685,122 shared parameters over 3 epochs with batch checkpoints saved every 1,000 steps.',
        metric: '11.7M Params · 44 min',
        angleDeg: -36,
        radiusScale: 1,
      },
      {
        id: 'hatem-node-size',
        label: 'Compact Footprint',
        category: 'Efficiency',
        description:
          'Produced the lightest Transformer export in the suite: 46.7 MB weights and 49.0 MB complete offline folder.',
        metric: '49.0 MB Full Export',
        angleDeg: 34,
        radiusScale: 0.96,
      },
      {
        id: 'hatem-node-eval',
        label: 'Balanced Precision & Recall',
        category: 'Held-Out Benchmark',
        description:
          'Reached 93.63% test accuracy and 93.65% across precision, recall, and binary F1 on the 4,958-review test split.',
        metric: '93.63% Acc · 93.65% F1',
        angleDeg: 145,
        radiusScale: 0.98,
      },
      {
        id: 'hatem-node-manifest',
        label: 'Manifest & Smoke Check',
        category: 'Artifact Integrity',
        description:
          'Benchmarked 18.62 ms/review median latency and validated clean offline reload of exported model and tokenizer.',
        metric: '18.62 ms Median',
        angleDeg: -146,
        radiusScale: 1.02,
      },
    ],
    technologies: [
      'Python',
      'PyTorch',
      'Hugging Face Transformers',
      'ALBERT',
      'AdamW + AMP',
      'Google Colab (T4)',
      'scikit-learn',
    ],
    links: [
      {
        label: 'GitHub',
        url: 'https://github.com/ahmed111hatem',
        handle: '@ahmed111hatem',
      },
    ],
    orbit: {
      ring: 1,
      radiusX: 0.86,
      radiusY: 0.66,
      tiltRad: 0.18,
      speedRad: 0.175,
      initialAngleRad: 0.52,
      glowHue: '124, 58, 237',
      rimTint: '#a78bfa',
    },
  },
  {
    id: 'sara',
    initial: 'S',
    photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzi6R6NoJq9R8U6YBsmWV2TKhwcoutbQynxEXO',
    shortName: 'Sara',
    fullName: 'Sara Hisham Sawi',
    role: 'ML Engineer · BERT-base',
    modelId: 'bert-base',
    modelName: 'BERT Base',
    modelSummary: '92.34% Acc · 92.50% F1 · 94.13% Recall',
    intro:
      'Owned the BERT-base fine-tuning pipeline—training all 109.5M parameters with atomic checkpoint restoration, validation-loss selection, and strict offline inference verification.',
    expertise: [
      'NLP Fine-Tuning',
      'Checkpoint Engineering',
      'Model Evaluation',
      'Offline Verification',
    ],
    contributions: [
      {
        id: 'sara-bert',
        title: 'BERT-base Full Fine-Tuning',
        category: 'Machine Learning',
        description:
          'Fine-tuned all 109,483,778 parameters of bert-base-uncased on the shared IMDB splits (max length 256, batch size 2) on Google Colab Tesla T4.',
        evidence: 'notebooks/models/bert_base_sara.ipynb',
      },
      {
        id: 'sara-checkpoint',
        title: 'Atomic Checkpointing & Validation Suite',
        category: 'Reliability Engineering',
        description:
          'Built atomic checkpoint save/load logic with global step restoration and pre-training sanity checks verifying tensor shapes and resume integrity.',
        evidence: 'Pre-training validation checks · best_model_meta.json',
      },
      {
        id: 'sara-eval',
        title: 'Held-Out Evaluation & Offline Export',
        category: 'Model Handoff',
        description:
          'Selected Epoch 1 by lowest validation loss (0.3758), achieving 92.34% test accuracy, 92.50% F1, and 94.13% positive recall, then verified local_files_only=True inference.',
        evidence: 'models/bert-base/ · 438 MB safetensors',
      },
    ],
    orbitNodes: [
      {
        id: 'sara-node-bert',
        label: 'BERT-base Fine-Tuning',
        category: 'Transformer Model',
        description:
          'Full fine-tuning of 109.5M parameters of bert-base-uncased at 256-token sequence length on Tesla T4 GPU.',
        metric: '109.5M Params · Max 256',
        angleDeg: -36,
        radiusScale: 1,
      },
      {
        id: 'sara-node-ckpt',
        label: 'Atomic Checkpointing',
        category: 'Training Resilience',
        description:
          'Implemented atomic checkpoint persistence and verified epoch/global-step restoration before running full training.',
        metric: '19,832 Steps/Epoch',
        angleDeg: 34,
        radiusScale: 0.96,
      },
      {
        id: 'sara-node-eval',
        label: 'Held-Out Evaluation',
        category: 'Benchmark Metrics',
        description:
          'Achieved 92.34% test accuracy, 92.50% F1, and 94.13% positive-class recall across the 4,958-sample test set.',
        metric: '92.34% Acc · 92.50% F1',
        angleDeg: 146,
        radiusScale: 0.98,
      },
      {
        id: 'sara-node-offline',
        label: 'Offline Smoke Test',
        category: 'Export Verification',
        description:
          'Verified five-file Hugging Face safetensors + BertTokenizer export reloads cleanly with local_files_only=True.',
        metric: 'models/bert-base',
        angleDeg: -146,
        radiusScale: 1.02,
      },
    ],
    technologies: [
      'Python',
      'PyTorch',
      'Hugging Face Transformers',
      'BERT',
      'Google Colab (T4)',
      'Jupyter Notebook',
      'scikit-learn',
    ],
    links: [],
    orbit: {
      ring: 1,
      radiusX: 0.86,
      radiusY: 0.66,
      tiltRad: 0.18,
      speedRad: 0.175,
      initialAngleRad: 3.66,
      glowHue: '156, 114, 250',
      rimTint: '#ddd6fe',
    },
  },
  {
    id: 'esmat',
    initial: 'E',
    photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzTGcJEDu6efABPcTHCDOZtMqSdgYyXVm19ju4',
    shortName: 'Esmat',
    fullName: 'Ahmed Esmat',
    role: 'ML Engineer · ELECTRA-small',
    modelId: 'electra-small',
    modelName: 'ELECTRA-small',
    modelSummary: '92.19% Acc · 92.24% F1 · 7.33 ms/review',
    intro:
      'Owned the ELECTRA-small discriminator fine-tuning workflow—combining high classification accuracy (92.19%) with rapid 7.33 ms/sample inference throughput for responsive local sentiment analysis.',
    expertise: [
      'NLP Fine-Tuning',
      'Efficient Inference',
      'Resumable Training Pipelines',
      'Model Evaluation',
    ],
    contributions: [
      {
        id: 'esmat-electra',
        title: 'ELECTRA-small Discriminator Training',
        category: 'Machine Learning',
        description:
          'Fine-tuned google/electra-small-discriminator across 3 full epochs (59,496 global steps) on the shared IMDB training split in Google Colab.',
        evidence: 'notebooks/models/electra_small_esmat.ipynb',
      },
      {
        id: 'esmat-speed',
        title: 'Speed-to-Accuracy Performance',
        category: 'Inference Efficiency',
        description:
          'Delivered 92.19% test accuracy and 92.24% F1 while sustaining 7.33 ms average test inference per review (136.4 reviews/sec).',
        evidence: '92.19% Acc · 7.33 ms/sample · 136.4/s',
      },
      {
        id: 'esmat-resume',
        title: 'Resumable Colab Checkpoint Workflow',
        category: 'Training Engineering',
        description:
          'Built mid-epoch batch-skipping checkpoint recovery persisted to Google Drive and exported the validated final Hugging Face artifact to models/electra-small/.',
        evidence: 'models/electra-small/ · best_model.pt (Epoch 3)',
      },
    ],
    orbitNodes: [
      {
        id: 'esmat-node-model',
        label: 'ELECTRA-small',
        category: 'Discriminator Model',
        description:
          'Full fine-tuning of google/electra-small-discriminator over 59,496 optimization steps with validation F1 selection.',
        metric: 'Epoch 3 Selected',
        angleDeg: -36,
        radiusScale: 1,
      },
      {
        id: 'esmat-node-speed',
        label: 'Fast Inference',
        category: 'Throughput',
        description:
          'Evaluated all 4,958 test reviews in 36.34 seconds—averaging 7.33 ms per review at 136.4 samples/sec.',
        metric: '7.33 ms · 136.4/s',
        angleDeg: 34,
        radiusScale: 0.96,
      },
      {
        id: 'esmat-node-metrics',
        label: 'Test Evaluation',
        category: 'Held-Out Benchmark',
        description:
          'Reached 92.19% test accuracy, 92.07% precision, 92.40% recall, and 92.24% F1 with confusion matrix [[2272, 198], [189, 2299]].',
        metric: '92.19% Acc · 92.24% F1',
        angleDeg: 146,
        radiusScale: 0.98,
      },
      {
        id: 'esmat-node-export',
        label: 'Resumable Handoff',
        category: 'Artifact Pipeline',
        description:
          'Persisted batch-level Drive recovery checkpoints and delivered exported safetensors + tokenizer to models/electra-small/.',
        metric: 'models/electra-small',
        angleDeg: -146,
        radiusScale: 1.02,
      },
    ],
    technologies: [
      'Python',
      'PyTorch',
      'Hugging Face Transformers',
      'ELECTRA',
      'Google Colab',
      'Jupyter Notebook',
      'scikit-learn',
    ],
    links: [],
    orbit: {
      ring: 2,
      radiusX: 1.15,
      radiusY: 0.86,
      tiltRad: -0.14,
      speedRad: 0.13,
      initialAngleRad: -1.45,
      glowHue: '139, 92, 246',
      rimTint: '#b49cfc',
    },
  },
  {
    id: 'abdelrahman',
    initial: 'A',
    photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzagPgifw8r4ZDCU9p7Gvk1ERVcYjnFLqohytz',
    shortName: 'Abdelrahman',
    fullName: 'Abdelrahman Eslam',
    role: 'ML Engineer · RoBERTa-base',
    modelId: 'roberta-base',
    modelName: 'RoBERTa-base',
    modelSummary: '91.59% Acc · 91.70% F1 · Local CUDA',
    intro:
      'Owned the RoBERTa-base local Windows GPU training workflow—combining BF16 mixed precision and gradient checkpointing to fine-tune a 478.9 MB model within a 4 GB VRAM budget.',
    expertise: [
      'NLP Fine-Tuning',
      'Local CUDA GPU Training',
      'Memory-Constrained Optimization',
      'Model Evaluation',
    ],
    contributions: [
      {
        id: 'abdelrahman-roberta',
        title: 'RoBERTa-base Full Fine-Tuning',
        category: 'Machine Learning',
        description:
          'Fine-tuned 100% of roberta-base weights locally on Windows using PyTorch CUDA 12.8, BF16 AMP, and gradient checkpointing over 3 epochs on the shared IMDB split.',
        evidence: 'notebooks/models/roberta_base_abdelrahman.ipynb',
      },
      {
        id: 'abdelrahman-vram',
        title: '4 GB VRAM Local Training Strategy',
        category: 'Systems & GPU Tuning',
        description:
          'Engineered hardware diagnostics, dynamic BF16/FP16 selection, and gradient accumulation (effective batch 3) to fit RoBERTa-base cleanly on an RTX 3050 Laptop GPU.',
        evidence: 'RTX 3050 4 GB VRAM · Gradient Checkpointing',
      },
      {
        id: 'abdelrahman-eval',
        title: 'Verified Metrics & Offline Export',
        category: 'Model Handoff',
        description:
          'Delivered 91.59% test accuracy, 91.70% F1 (92.56% recall), and 14.85 ms/review average test inference, exporting a verified 478.91 MB safetensors + BPE tokenizer bundle.',
        evidence: 'results/metrics/roberta_base_metrics.json · 478.91 MB',
      },
    ],
    orbitNodes: [
      {
        id: 'abdelrahman-node-model',
        label: 'RoBERTa-base',
        category: 'Transformer Model',
        description:
          'Full fine-tuning of roberta-base with BPE tokenization (50,265 vocab) over 3 epochs on 39,663 training reviews.',
        metric: '3 Epochs · BF16 AMP',
        angleDeg: -36,
        radiusScale: 1,
      },
      {
        id: 'abdelrahman-node-gpu',
        label: 'Local Windows CUDA',
        category: 'VRAM Optimization',
        description:
          'Trained locally on a 4 GB RTX 3050 Laptop GPU using gradient checkpointing and gradient accumulation.',
        metric: '4 GB VRAM · Local Win',
        angleDeg: 34,
        radiusScale: 0.96,
      },
      {
        id: 'abdelrahman-node-eval',
        label: 'Evaluation & Metrics',
        category: 'Held-Out Benchmark',
        description:
          'Achieved 91.59% test accuracy, 91.70% positive-class F1, and 14.85 ms average inference latency across 4,958 reviews.',
        metric: '91.59% Acc · 91.70% F1',
        angleDeg: 146,
        radiusScale: 0.98,
      },
      {
        id: 'abdelrahman-node-export',
        label: 'Offline Export',
        category: 'Model Handoff',
        description:
          'Exported integrity-verified 478.91 MB safetensors weights and tokenizer files into models/roberta-base/.',
        metric: '478.91 MB Verified',
        angleDeg: -146,
        radiusScale: 1.02,
      },
    ],
    technologies: [
      'Python',
      'PyTorch',
      'Hugging Face Transformers',
      'RoBERTa',
      'CUDA 12.8 / BF16',
      'Jupyter Notebook',
      'scikit-learn',
    ],
    links: [],
    orbit: {
      ring: 2,
      radiusX: 1.15,
      radiusY: 0.86,
      tiltRad: -0.14,
      speedRad: 0.13,
      initialAngleRad: 1.72,
      glowHue: '129, 76, 242',
      rimTint: '#a78bfa',
    },
  },
] as const;

export const TA_MENTOR: DeveloperProfile = {
  id: 'ta-abdulrahman',
  initial: 'A',
  photoUrl: 'https://f49838zn07.ufs.sh/f/kOegvl1c9uGzlcSiFHiAeYozVjrabNDtZ1g7PBx4qfcUMOKI',
  isTa: true,
  shortName: 'TA.AbdulRahman',
  fullName: 'TA.AbdulRahman',
  role: 'Teaching Assistant · Project Reviewer',
  modelId: 'project-discussion',
  modelName: 'Project Discussion',
  modelSummary: 'Evaluation · Architecture · Mentorship',
  intro:
    'Teaching Assistant overseeing the technical discussion, evaluation, and architectural review of Sentiment Studio—guiding the six-member team across the shared IMDB pipeline, local Transformer benchmarks, and full-stack offline inference delivery.',
  expertise: [
    'Project Evaluation',
    'NLP & AI Mentorship',
    'Technical Discussion',
    'Architecture Review',
  ],
  contributions: [
    {
      id: 'ta-pipeline-review',
      category: 'Dataset & Methodology',
      title: 'Shared Pipeline & Split Review',
      description:
        'Evaluates the leakage-safe 50,000-sample IMDB train/validation/test split and preprocessing consistency across every team experiment.',
      evidence: 'Shared 35k / 5k / 10k IMDB Benchmark',
    },
    {
      id: 'ta-model-discussion',
      category: 'Transformer Suite',
      title: 'Six-Model Comparison & Tradeoffs',
      description:
        'Discusses accuracy, macro F1, inference latency, and model footprint tradeoffs across DistilBERT, ELECTRA-small, BERT Base, RoBERTa-base, ALBERT-base-v2, and DeBERTa-v3-small.',
      evidence: '6 Fine-Tuned Local Checkpoints',
    },
    {
      id: 'ta-system-review',
      category: 'System Architecture',
      title: 'Offline Full-Stack Delivery Check',
      description:
        'Reviews the local FastAPI inference server, hardware-aware CUDA/CPU runtime, and interactive Sentiment Studio frontend experience.',
      evidence: 'FastAPI Backend + React Studio UI',
    },
  ],
  orbitNodes: [
    {
      id: 'ta-node-discussion',
      label: 'Project Discussion',
      category: 'Final Review',
      description:
        'Leads the Sentiment Studio technical discussion covering methodology, model results, and live inference.',
      metric: '6-Member Team Review',
      angleDeg: -138,
      radiusScale: 0.96,
    },
    {
      id: 'ta-node-pipeline',
      label: 'Pipeline Integrity',
      category: 'Methodology',
      description:
        'Verifies unified split integrity and fair cross-model evaluation without data leakage.',
      metric: '50,000 IMDB Reviews',
      angleDeg: -38,
      radiusScale: 1.0,
    },
    {
      id: 'ta-node-models',
      label: 'Transformer Suite',
      category: 'Model Evaluation',
      description:
        'Assesses precision, recall, F1, and speed tradeoffs across all six fine-tuned Transformer architectures.',
      metric: 'Up to 94.79% F1',
      angleDeg: 38,
      radiusScale: 1.02,
    },
    {
      id: 'ta-node-studio',
      label: 'Sentiment Studio',
      category: 'Full-Stack System',
      description:
        'Reviews the offline-capable FastAPI API and interactive visual studio built for live demonstration.',
      metric: 'Local CUDA & CPU',
      angleDeg: 142,
      radiusScale: 0.98,
    },
  ],
  technologies: [
    'Hugging Face Transformers',
    'PyTorch & CUDA',
    'IMDB Benchmark Split',
    'FastAPI Backend',
    'React & TypeScript',
  ],
  links: [],
  orbit: {
    ring: 0,
    radiusX: 0.56,
    radiusY: 0.44,
    tiltRad: -0.21,
    speedRad: 0.22,
    initialAngleRad: 0.45,
    glowHue: '245, 185, 92',
    rimTint: '#fbbf24',
  },
};

export function getDeveloperById(id: string | null): DeveloperProfile | null {
  if (!id) return null;
  if (id === TA_MENTOR.id) return TA_MENTOR;
  return DEVELOPER_PROFILES.find((dev) => dev.id === id) ?? null;
}
