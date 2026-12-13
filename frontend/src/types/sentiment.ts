export type SentimentLabel = 'negative' | 'positive';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  device: string;
  default_model_id: string;
  model_available: boolean;
  model_loaded: boolean;
  loaded_models: string[];
  model_error: string | null;
}

export type BackendModelStatus = 'ready' | 'unavailable' | 'pending';

export interface ModelInfo {
  id: string;
  display_name: string;
  owner: string;
  type: string;
  pretrained_name: string | null;
  enabled: boolean;
  available: boolean;
  loaded: boolean;
  max_length: number;
  status: BackendModelStatus;
  error: string | null;
}

export interface ModelsResponse {
  default_model_id: string;
  device: string;
  loaded_models: string[];
  models: ModelInfo[];
}

export interface PredictRequest {
  text: string;
  model_id?: string;
}

export interface SentimentProbabilities {
  negative: number;
  positive: number;
}

export interface PredictResponse {
  model_id: string;
  model_display_name: string;
  label: SentimentLabel;
  label_id: 0 | 1;
  confidence: number;
  probabilities: SentimentProbabilities;
  inference_time_ms: number;
  model_load_time_ms: number;
  device: string;
  truncated: boolean;
  token_count: number;
  max_length: number;
}

/** Frontend-only visual intensity & dwell floor setting. Never sent to /api/predict. */
export type VisualEffort = 'low' | 'high' | 'extra-max';

export type VisualEffortLabel = 'Low' | 'High' | 'Extra Max';

export type AnalysisPhase = 'idle' | 'squeezing' | 'thinking' | 'results' | 'error';

export type ActiveWorkspace = 'analyze' | 'compare' | 'developers';

export interface SessionRunRecord {
  id: string;
  text: string;
  timestamp: string;
  createdAt: number;
  prediction: PredictResponse;
}

export const MAX_REVIEW_CHARS = 10_000;
export const MAX_COMPARISON_RUNS = 6;

export const VISUAL_EFFORT_LABELS: Record<VisualEffort, VisualEffortLabel> = {
  low: 'Low',
  high: 'High',
  'extra-max': 'Extra Max',
};

export const VISUAL_EFFORT_FROM_LABEL: Record<VisualEffortLabel, VisualEffort> = {
  Low: 'low',
  High: 'high',
  'Extra Max': 'extra-max',
};

export const VISUAL_EFFORT_CONFIG: Record<
  VisualEffort,
  {
    label: VisualEffortLabel;
    squeezeMs: number;
    dwellMs: number;
    staggerMs: number;
    spotlightRadius: number;
    enableStars: boolean;
    particleCount: number;
    enableTilt: boolean;
    enableMagnetism: boolean;
    orbSpeed: number;
    orbDots: number;
    sparkBoost: number;
  }
> = {
  low: {
    label: 'Low',
    squeezeMs: 220,
    dwellMs: 300,
    staggerMs: 25,
    spotlightRadius: 220,
    enableStars: false,
    particleCount: 0,
    enableTilt: false,
    enableMagnetism: false,
    orbSpeed: 0.85,
    orbDots: 0.85,
    sparkBoost: 0.5,
  },
  high: {
    label: 'High',
    squeezeMs: 320,
    dwellMs: 650,
    staggerMs: 50,
    spotlightRadius: 300,
    enableStars: false,
    particleCount: 16,
    enableTilt: false,
    enableMagnetism: false,
    orbSpeed: 1,
    orbDots: 1,
    sparkBoost: 1,
  },
  'extra-max': {
    label: 'Extra Max',
    squeezeMs: 380,
    dwellMs: 1100,
    staggerMs: 75,
    spotlightRadius: 380,
    enableStars: true,
    particleCount: 28,
    enableTilt: true,
    enableMagnetism: true,
    orbSpeed: 1.2,
    orbDots: 1.3,
    sparkBoost: 1.4,
  },
};
