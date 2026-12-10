import { ExternalLink } from 'lucide-react';
import type { ModelInfo, PredictResponse } from '../../../types/sentiment';
import { resolveModelMetadata } from '../../../utils/modelMetadata';

interface ModelProvenanceCardProps {
  prediction: PredictResponse;
  backendModels?: readonly ModelInfo[];
  onOpenModelSpecs: () => void;
}

export function ModelProvenanceCard({
  prediction,
  backendModels = [],
  onOpenModelSpecs,
}: ModelProvenanceCardProps) {
  const meta = resolveModelMetadata(prediction, backendModels);

  return (
    <div className="bento-card studio-provenance">
      <div className="bento-card__top">
        <span className="studio-card-heading">Model provenance</span>
        <span className="studio-muted mono">Offline local</span>
      </div>

      <div className="provenance-header">
        <h3 className="studio-provenance__name">{meta.displayName}</h3>
        <p className="studio-provenance__sub">
          {meta.owner ?? 'Unassigned contributor'}
          {meta.architecture ? ` · ${meta.architecture}` : ''}
        </p>
      </div>

      <dl className="studio-spec-grid">
        <div>
          <dt>Checkpoint</dt>
          <dd className="mono" title={meta.checkpoint ?? undefined}>
            {meta.checkpoint ?? meta.id}
          </dd>
        </div>
        <div>
          <dt>Token limit</dt>
          <dd className="mono">{prediction.max_length} tokens</dd>
        </div>
        <div>
          <dt>Verified IMDB F1</dt>
          <dd className={`mono${meta.verifiedEval ? ' studio-accent-ink' : ''}`}>
            {meta.verifiedEval ? `${(meta.verifiedEval.f1 * 100).toFixed(2)}%` : 'Not benchmarked'}
          </dd>
        </div>
        <div>
          <dt>Verified accuracy</dt>
          <dd className="mono">
            {meta.verifiedEval ? `${(meta.verifiedEval.accuracy * 100).toFixed(2)}%` : '—'}
          </dd>
        </div>
      </dl>

      <div className="verdict-footer">
        <span className="mono verdict-footer__meta">{meta.id}</span>
        <button type="button" className="studio-btn studio-btn--subtle" onClick={onOpenModelSpecs}>
          <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
          <span>View Specs</span>
        </button>
      </div>
    </div>
  );
}
