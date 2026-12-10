import { TEAM_MODEL_REGISTRY, VERIFIED_MODEL_EVAL_BY_ID, type VerifiedModelEvalSummary } from '../data/modelSpecs';
import type { ModelInfo, PredictResponse } from '../types/sentiment';

export interface ResolvedModelMetadata {
  id: string;
  displayName: string;
  owner: string | null;
  architecture: string | null;
  checkpoint: string | null;
  verifiedEval: VerifiedModelEvalSummary | null;
}

function formatArchitecture(type: string | null | undefined): string | null {
  if (!type) return null;
  const normalized = type.trim().toLowerCase();
  if (normalized === 'transformer') return 'Transformer';
  if (normalized === 'baseline') return 'Classical Baseline';
  return type.charAt(0).toUpperCase() + type.slice(1);
}

/**
 * Resolves truthful model metadata strictly from the prediction response,
 * live backend `/api/models` list, and verified static registry/metrics.
 * Never fabricates missing metadata or benchmark scores.
 */
export function resolveModelMetadata(
  prediction: PredictResponse,
  backendModels: readonly ModelInfo[] = [],
): ResolvedModelMetadata {
  const liveModel = backendModels.find((m) => m.id === prediction.model_id);
  const registryEntry = TEAM_MODEL_REGISTRY.find((m) => m.id === prediction.model_id);
  const verifiedEval = VERIFIED_MODEL_EVAL_BY_ID[prediction.model_id] ?? null;

  return {
    id: prediction.model_id,
    displayName: prediction.model_display_name || liveModel?.display_name || registryEntry?.displayName || prediction.model_id,
    owner: liveModel?.owner ?? registryEntry?.owner ?? null,
    architecture: formatArchitecture(liveModel?.type ?? registryEntry?.type ?? null),
    checkpoint: liveModel?.pretrained_name ?? registryEntry?.baseCheckpoint ?? null,
    verifiedEval,
  };
}
