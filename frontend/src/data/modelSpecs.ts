export interface EpochRecord {
  epoch: number;
  trainAccuracy: number;
  valAccuracy: number;
  valF1: number;
  valLoss: number;
}

export interface RegistryModelItem {
  id: string;
  displayName: string;
  owner: string;
  type: 'baseline' | 'transformer';
  baseCheckpoint: string;
  maxLength: number;
  status: 'active' | 'planned';
}

/**
 * Verified local evaluation data from `results/metrics/distilbert_metrics.json`
 * and `config/models_registry.json`.
 */
export const DISTILBERT_EVAL = {
  modelId: 'distilbert',
  displayName: 'DistilBERT',
  owner: 'Eyad',
  baseCheckpoint: 'distilbert/distilbert-base-uncased',
  strategy: 'Full fine-tuning',
  exportSizeMb: 256.1,
  maxLength: 128,
  dataset: {
    name: 'IMDB Movie Reviews (Shared Cleaned Splits)',
    train: 39_663,
    validation: 4_957,
    test: 4_958,
  },
  hardware: {
    gpu: 'NVIDIA GeForce RTX 3050 Laptop GPU',
    precision: 'bfloat16 (AMP)',
    trainingMinutes: 78.2,
    avgInferenceMs: 4.3,
    throughputPerSec: 232.5,
  },
  testMetrics: {
    accuracy: 0.895119,
    f1: 0.896,
    precision: 0.89172,
    recall: 0.900322,
    macroF1: 0.895111,
  },
  confusionMatrix: {
    tn: 2198,
    fp: 272,
    fn: 248,
    tp: 2240,
  },
  epochs: [
    { epoch: 1, trainAccuracy: 0.8341, valAccuracy: 0.8604, valF1: 0.8625, valLoss: 0.503 },
    { epoch: 2, trainAccuracy: 0.918, valAccuracy: 0.8701, valF1: 0.8689, valLoss: 0.583 },
    { epoch: 3, trainAccuracy: 0.9659, valAccuracy: 0.8711, valF1: 0.8728, valLoss: 0.774 },
  ] as readonly EpochRecord[],
} as const;

export interface VerifiedModelEvalSummary {
  f1: number;
  accuracy: number;
  precision: number;
  recall: number;
}

/**
 * Only models with verified local evaluation artifacts in `results/metrics/`
 * appear here. Do not add fabricated metrics for untrained models.
 */
export const VERIFIED_MODEL_EVAL_BY_ID: Readonly<Record<string, VerifiedModelEvalSummary>> = {
  distilbert: {
    f1: DISTILBERT_EVAL.testMetrics.f1,
    accuracy: DISTILBERT_EVAL.testMetrics.accuracy,
    precision: DISTILBERT_EVAL.testMetrics.precision,
    recall: DISTILBERT_EVAL.testMetrics.recall,
  },
};

export const TEAM_MODEL_REGISTRY: readonly RegistryModelItem[] = [
  {
    id: 'distilbert',
    displayName: 'DistilBERT',
    owner: 'Eyad',
    type: 'transformer',
    baseCheckpoint: 'distilbert-base-uncased',
    maxLength: 128,
    status: 'active',
  },
  {
    id: 'roberta-base',
    displayName: 'RoBERTa-base',
    owner: 'Abdelrahman',
    type: 'transformer',
    baseCheckpoint: 'roberta-base',
    maxLength: 128,
    status: 'planned',
  },
  {
    id: 'baseline-tfidf-logreg',
    displayName: 'TF-IDF + Logistic Regression',
    owner: 'Shared Team',
    type: 'baseline',
    baseCheckpoint: 'scikit-learn pipeline',
    maxLength: 128,
    status: 'planned',
  },
  {
    id: 'electra-small',
    displayName: 'ELECTRA-small',
    owner: 'Esmat',
    type: 'transformer',
    baseCheckpoint: 'google/electra-small-discriminator',
    maxLength: 256,
    status: 'active',
  },
  {
    id: 'bert-base',
    displayName: 'BERT Base',
    owner: 'Sara',
    type: 'transformer',
    baseCheckpoint: 'bert-base-uncased',
    maxLength: 256,
    status: 'active',
  },
  {
    id: 'albert-base-v2',
    displayName: 'ALBERT Base v2',
    owner: 'Hatem',
    type: 'transformer',
    baseCheckpoint: 'albert-base-v2',
    maxLength: 256,
    status: 'active',
  },
  {
    id: 'deberta-v3-small',
    displayName: 'DeBERTa-v3-small',
    owner: 'Moatasem',
    type: 'transformer',
    baseCheckpoint: 'microsoft/deberta-v3-small',
    maxLength: 256,
    status: 'active',
  },
] as const;
