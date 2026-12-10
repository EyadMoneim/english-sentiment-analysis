import type { ModelInfo, SessionRunRecord } from '../types/sentiment';

/**
 * Prototype datasets using the exact production `SessionRunRecord`,
 * `PredictResponse`, and `ModelInfo` TypeScript schemas.
 * Verified IMDB metrics come strictly from `VERIFIED_MODEL_EVAL_BY_ID`
 * (`distilbert` only); other models honestly show unbenchmarked where absent.
 */
export const PROTOTYPE_MODELS: readonly ModelInfo[] = [
  {
    id: 'distilbert',
    display_name: 'DistilBERT',
    owner: 'Eyad',
    type: 'transformer',
    pretrained_name: 'distilbert-base-uncased',
    enabled: true,
    available: true,
    loaded: true,
    max_length: 128,
    status: 'ready',
    error: null,
  },
  {
    id: 'roberta-base',
    display_name: 'RoBERTa-base',
    owner: 'Abdelrahman',
    type: 'transformer',
    pretrained_name: 'roberta-base',
    enabled: true,
    available: true,
    loaded: false,
    max_length: 256,
    status: 'ready',
    error: null,
  },
  {
    id: 'albert-base-v2',
    display_name: 'ALBERT Base v2',
    owner: 'Hatem',
    type: 'transformer',
    pretrained_name: 'albert-base-v2',
    enabled: true,
    available: true,
    loaded: false,
    max_length: 128,
    status: 'ready',
    error: null,
  },
];

export const PROTOTYPE_ANALYSIS_SCENARIOS: Record<
  'positive-warm' | 'negative-truncated-cold' | 'borderline-warm',
  { label: string; run: SessionRunRecord }
> = {
  'positive-warm': {
    label: 'Positive · Warm · 42/128',
    run: {
      id: 'proto-run-pos-warm',
      text: 'A remarkably assured piece of filmmaking. The cinematography lingers with quiet confidence, every performance feels lived-in, and the final act earns its emotional weight without leaning on cheap melodrama.',
      timestamp: '10:14 PM',
      createdAt: 1733861640000,
      prediction: {
        model_id: 'distilbert',
        model_display_name: 'DistilBERT',
        label: 'positive',
        label_id: 1,
        confidence: 0.9642,
        probabilities: {
          positive: 0.9642,
          negative: 0.0358,
        },
        inference_time_ms: 4.35,
        model_load_time_ms: 0,
        device: 'cuda',
        truncated: false,
        token_count: 42,
        max_length: 128,
      },
    },
  },
  'negative-truncated-cold': {
    label: 'Negative · Cold · Truncated 256/256',
    run: {
      id: 'proto-run-neg-cold',
      text: 'Despite an intriguing premise and striking production design, the screenplay unravels halfway through under repetitive exposition, stilted dialogue, and an unearned third-act twist that drains all narrative tension. By the closing montage, none of the characters have evolved beyond their opening archetypes, and the score tries to manufacture urgency that the editing never earns.',
      timestamp: '10:17 PM',
      createdAt: 1733861820000,
      prediction: {
        model_id: 'roberta-base',
        model_display_name: 'RoBERTa-base',
        label: 'negative',
        label_id: 0,
        confidence: 0.8874,
        probabilities: {
          positive: 0.1126,
          negative: 0.8874,
        },
        inference_time_ms: 9.82,
        model_load_time_ms: 842.4,
        device: 'cuda',
        truncated: true,
        token_count: 256,
        max_length: 256,
      },
    },
  },
  'borderline-warm': {
    label: 'Borderline · Warm · 78/128',
    run: {
      id: 'proto-run-borderline',
      text: 'Ambitious in structure and visually arresting, though the uneven pacing and detached lead performance make it easier to admire than to genuinely feel. Moments of real brilliance sit right next to flat stretches.',
      timestamp: '10:21 PM',
      createdAt: 1733862060000,
      prediction: {
        model_id: 'albert-base-v2',
        model_display_name: 'ALBERT Base v2',
        label: 'positive',
        label_id: 1,
        confidence: 0.6184,
        probabilities: {
          positive: 0.6184,
          negative: 0.3816,
        },
        inference_time_ms: 6.14,
        model_load_time_ms: 0,
        device: 'cuda',
        truncated: false,
        token_count: 78,
        max_length: 128,
      },
    },
  },
};

export const PROTOTYPE_COMPARISON_SETS: Record<
  'multi-review' | 'same-review',
  { label: string; runs: SessionRunRecord[] }
> = {
  'multi-review': {
    label: '3 Models · Mixed Texts & Caps',
    runs: [
      PROTOTYPE_ANALYSIS_SCENARIOS['positive-warm'].run,
      PROTOTYPE_ANALYSIS_SCENARIOS['negative-truncated-cold'].run,
      PROTOTYPE_ANALYSIS_SCENARIOS['borderline-warm'].run,
    ],
  },
  'same-review': {
    label: '3 Models · Identical Review',
    runs: [
      PROTOTYPE_ANALYSIS_SCENARIOS['positive-warm'].run,
      {
        id: 'proto-same-roberta',
        text: PROTOTYPE_ANALYSIS_SCENARIOS['positive-warm'].run.text,
        timestamp: '10:24 PM',
        createdAt: 1733862240000,
        prediction: {
          model_id: 'roberta-base',
          model_display_name: 'RoBERTa-base',
          label: 'positive',
          label_id: 1,
          confidence: 0.9815,
          probabilities: { positive: 0.9815, negative: 0.0185 },
          inference_time_ms: 8.64,
          model_load_time_ms: 794.2,
          device: 'cuda',
          truncated: false,
          token_count: 45,
          max_length: 256,
        },
      },
      {
        id: 'proto-same-albert',
        text: PROTOTYPE_ANALYSIS_SCENARIOS['positive-warm'].run.text,
        timestamp: '10:25 PM',
        createdAt: 1733862300000,
        prediction: {
          model_id: 'albert-base-v2',
          model_display_name: 'ALBERT Base v2',
          label: 'positive',
          label_id: 1,
          confidence: 0.9138,
          probabilities: { positive: 0.9138, negative: 0.0862 },
          inference_time_ms: 5.92,
          model_load_time_ms: 0,
          device: 'cuda',
          truncated: false,
          token_count: 47,
          max_length: 128,
        },
      },
    ],
  },
};
