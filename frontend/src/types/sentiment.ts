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
