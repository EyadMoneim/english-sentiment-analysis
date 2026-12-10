/// <reference types="vite/client" />

import type {
  HealthResponse,
  ModelsResponse,
  PredictRequest,
  PredictResponse,
} from '../types/sentiment';

const DEFAULT_API_BASE_URL = 'http://localhost:8000';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export class ApiRequestError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

interface ValidationErrorItem {
  msg?: string;
  loc?: Array<string | number>;
}

function isAbortError(error: unknown, signal?: AbortSignal | null): boolean {
  if (signal?.aborted) return true;
  return error instanceof DOMException && error.name === 'AbortError';
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') {
    return fallback;
  }

  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => (item as ValidationErrorItem)?.msg)
      .filter((msg): msg is string => typeof msg === 'string' && msg.trim().length > 0);
    if (messages.length > 0) {
      return messages.join(' ');
    }
  }

  return fallback;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch (err) {
    if (isAbortError(err, init?.signal)) {
      throw err;
    }
    throw new ApiRequestError(
      `Cannot reach the local backend at ${API_BASE_URL}. Confirm the FastAPI server is running on localhost:8000.`,
    );
  }

  let parsedBody: unknown = null;
  try {
    parsedBody = await response.json();
  } catch {
    parsedBody = null;
  }

  if (!response.ok) {
    const fallback = `Backend returned HTTP ${response.status}.`;
    throw new ApiRequestError(extractErrorMessage(parsedBody, fallback), response.status);
  }

  return parsedBody as T;
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health', {
    method: 'GET',
    signal,
  });
}

export function fetchModels(signal?: AbortSignal): Promise<ModelsResponse> {
  return requestJson<ModelsResponse>('/api/models', {
    method: 'GET',
    signal,
  });
}

export function predictSentiment(
  text: string,
  modelId = 'distilbert',
  signal?: AbortSignal,
): Promise<PredictResponse> {
  const payload: PredictRequest = {
    text,
    model_id: modelId,
  };

  return requestJson<PredictResponse>('/api/predict', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}
