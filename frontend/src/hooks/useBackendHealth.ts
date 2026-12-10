import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchHealth, fetchModels } from '../api/sentimentApi';
import type { HealthResponse, ModelInfo, PredictResponse } from '../types/sentiment';

export function useBackendHealth() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isLoadingHealth, setIsLoadingHealth] = useState(true);
  const controllerRef = useRef<AbortController | null>(null);

  const refreshHealth = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setIsLoadingHealth(true);
    try {
      const [snapshot, modelsResult] = await Promise.all([
        fetchHealth(controller.signal),
        fetchModels(controller.signal).catch(() => null),
      ]);
      if (controller.signal.aborted) return;
      setHealth(snapshot);
      setModels(modelsResult?.models ?? []);
      setHealthError(null);
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setHealth(null);
      setModels([]);
      setHealthError(
        err instanceof Error ? err.message : 'Unable to reach the local backend service.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingHealth(false);
      }
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    return () => {
      controllerRef.current?.abort();
    };
  }, [refreshHealth]);

  const syncFromPrediction = useCallback((result: PredictResponse) => {
    setHealth((prev) =>
      prev
        ? {
            ...prev,
            status: 'ok',
            device: result.device,
            model_available: true,
            model_loaded: true,
            // Single-slot VRAM manager keeps only the active predicted model resident.
            loaded_models: [result.model_id],
            model_error: null,
          }
        : {
            status: 'ok',
            device: result.device,
            default_model_id: result.model_id,
            model_available: true,
            model_loaded: true,
            loaded_models: [result.model_id],
            model_error: null,
          },
    );
    setModels((prev) =>
      prev.map((model) =>
        model.id === result.model_id
          ? { ...model, available: true, loaded: true, status: 'ready', error: null }
          : { ...model, loaded: false },
      ),
    );
    setHealthError(null);
  }, []);

  return {
    health,
    models,
    healthError,
    isLoadingHealth,
    refreshHealth,
    syncFromPrediction,
  };
}
