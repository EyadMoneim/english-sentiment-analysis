import { ExternalLink, ShieldCheck } from 'lucide-react';
import { TEAM_MODEL_REGISTRY, VERIFIED_MODEL_EVAL_BY_ID } from '../../../data/modelSpecs';
import type { PredictResponse } from '../../../types/sentiment';

interface ModelProvenanceCardProps {
  prediction: PredictResponse;
  onOpenModelSpecs: () => void;
}

export function ModelProvenanceCard({ prediction, onOpenModelSpecs }: ModelProvenanceCardProps) {
  const registryEntry = TEAM_MODEL_REGISTRY.find((m) => m.id === prediction.model_id);
  const owner = registryEntry?.owner ?? 'Team Member';
  const verifiedEval = VERIFIED_MODEL_EVAL_BY_ID[prediction.model_id];
  const evalF1 = verifiedEval ? `${(verifiedEval.f1 * 100).toFixed(2)}%` : 'Pending evaluation';

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="bento-card__label">Model Provenance</span>
        <span className="tag-pill tag-pill--purple">
          <ShieldCheck size={11} strokeWidth={2} aria-hidden="true" />
          <span>100% Offline</span>
        </span>
      </div>

      <div>
        <h3 className="provenance-name">{prediction.model_display_name}</h3>
        <p className="provenance-sub">
          {prediction.model_id} · Owner: {owner}
        </p>
      </div>

      <dl className="meta-kv-list">
        <div className="meta-kv">
          <dt>Verified IMDB F1</dt>
          <dd>{evalF1}</dd>
        </div>
        <div className="meta-kv">
          <dt>Checkpoint</dt>
          <dd>Local safetensors</dd>
        </div>
      </dl>

      <div style={{ marginTop: '4px' }}>
        <button type="button" className="studio-btn studio-btn--subtle" onClick={onOpenModelSpecs}>
          <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
          <span>View Specs</span>
        </button>
      </div>
    </div>
  );
}
