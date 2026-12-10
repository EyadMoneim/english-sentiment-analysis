import { useCallback, useEffect, useState } from 'react';
import {
  MAX_COMPARISON_RUNS,
  type PredictResponse,
  type SessionRunRecord,
} from '../types/sentiment';

const STORAGE_KEY = 'sentiment-studio-session-runs-v1';
const MAX_SAVED_RUNS = 20;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidPrediction(value: unknown): value is PredictResponse {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  const probs = p.probabilities as Record<string, unknown> | undefined;
  return (
    typeof p.model_id === 'string' &&
    typeof p.model_display_name === 'string' &&
    (p.label === 'positive' || p.label === 'negative') &&
    (p.label_id === 0 || p.label_id === 1) &&
    isFiniteNumber(p.confidence) &&
    Boolean(probs) &&
    isFiniteNumber(probs?.positive) &&
    isFiniteNumber(probs?.negative) &&
    isFiniteNumber(p.inference_time_ms) &&
    isFiniteNumber(p.model_load_time_ms) &&
    typeof p.device === 'string' &&
    typeof p.truncated === 'boolean' &&
    isFiniteNumber(p.token_count) &&
    isFiniteNumber(p.max_length) &&
    p.max_length >= 1
  );
}

function isValidRecord(value: unknown): value is SessionRunRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.trim().length > 0 &&
    typeof r.text === 'string' &&
    r.text.trim().length > 0 &&
    typeof r.timestamp === 'string' &&
    isFiniteNumber(r.createdAt) &&
    isValidPrediction(r.prediction)
  );
}

function readStoredRuns(): SessionRunRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return [];
    }
    const valid = parsed.filter(isValidRecord).slice(0, MAX_SAVED_RUNS);
    if (valid.length !== parsed.length) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
      } catch {
        // Ignore storage write failure.
      }
    }
    return valid;
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access failure.
    }
    return [];
  }
}

function writeStoredRuns(runs: SessionRunRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
  } catch {
    // Gracefully degrade when localStorage is unavailable or quota is exceeded.
  }
}

export function useSessionHistory() {
  const [runs, setRuns] = useState<SessionRunRecord[]>(readStoredRuns);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    writeStoredRuns(runs);
  }, [runs]);

  useEffect(() => {
    const validIds = new Set(runs.map((run) => run.id));
    setCompareIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [runs]);

  const addRun = useCallback((text: string, prediction: PredictResponse): SessionRunRecord => {
    const now = Date.now();
    const record: SessionRunRecord = {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      text: text.trim(),
      createdAt: now,
      timestamp: new Date(now).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      prediction,
    };

    setRuns((prev) => [record, ...prev].slice(0, MAX_SAVED_RUNS));
    return record;
  }, []);

  const removeRun = useCallback((id: string) => {
    setRuns((prev) => prev.filter((run) => run.id !== id));
    setCompareIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const clearRuns = useCallback(() => {
    setRuns([]);
    setCompareIds([]);
  }, []);

  const toggleCompareId = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_COMPARISON_RUNS) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  }, []);

  const selectCompareIds = useCallback((ids: string[]) => {
    setCompareIds(ids.slice(0, MAX_COMPARISON_RUNS));
  }, []);

  const clearCompareSelection = useCallback(() => {
    setCompareIds([]);
  }, []);

  return {
    runs,
    compareIds,
    addRun,
    removeRun,
    clearRuns,
    toggleCompareId,
    selectCompareIds,
    clearCompareSelection,
  };
}
