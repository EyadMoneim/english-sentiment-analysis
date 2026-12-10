import { AlertTriangle } from 'lucide-react';
import type { PredictResponse } from '../../../types/sentiment';

interface TokenBudgetCardProps {
  prediction: PredictResponse;
  reviewText: string;
}

export function TokenBudgetCard({ prediction, reviewText }: TokenBudgetCardProps) {
  const ratio = Math.min(100, (prediction.token_count / Math.max(1, prediction.max_length)) * 100);
  const words = reviewText.trim() ? reviewText.trim().split(/\s+/).length : 0;

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="bento-card__label">Token Window</span>
        {prediction.truncated ? (
          <span className="tag-pill tag-pill--warn">Truncated</span>
        ) : (
          <span className="tag-pill tag-pill--purple">Within limit</span>
        )}
      </div>

      <div className="token-gauge-wrap">
        <div className="kpi-hero">
          {prediction.token_count}
          <span className="kpi-hero__unit">/ {prediction.max_length}</span>
        </div>
        <div
          className="chart-track"
          role="progressbar"
          aria-label="Token window utilization"
          aria-valuenow={prediction.token_count}
          aria-valuemin={0}
          aria-valuemax={prediction.max_length}
        >
          <div className="chart-fill chart-fill--primary" style={{ width: `${Math.max(2, ratio)}%` }} />
        </div>
      </div>

      {prediction.truncated ? (
        <div className="token-warn-banner" role="note">
          <AlertTriangle size={14} strokeWidth={2} style={{ flex: 'none' }} aria-hidden="true" />
          <span>Input exceeded {prediction.max_length} tokens and was truncated.</span>
        </div>
      ) : null}

      <dl className="meta-kv-list">
        <div className="meta-kv">
          <dt>Utilization</dt>
          <dd>{ratio.toFixed(0)}%</dd>
        </div>
        <div className="meta-kv">
          <dt>Input length</dt>
          <dd>
            {words.toLocaleString()} words · {reviewText.length.toLocaleString()} chars
          </dd>
        </div>
      </dl>
    </div>
  );
}
