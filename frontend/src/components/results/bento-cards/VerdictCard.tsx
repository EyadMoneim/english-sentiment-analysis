import { useState } from 'react';
import { Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { PredictResponse } from '../../../types/sentiment';

interface VerdictCardProps {
  prediction: PredictResponse;
  reviewText: string;
}

function getCertaintyBand(confidence: number): string {
  if (confidence >= 0.9) return 'Very high certainty';
  if (confidence >= 0.75) return 'High certainty';
  if (confidence >= 0.6) return 'Moderate certainty';
  return 'Borderline confidence';
}

export function VerdictCard({ prediction, reviewText }: VerdictCardProps) {
  const [copied, setCopied] = useState(false);
  const isPositive = prediction.label === 'positive';
  const verdictLabel = isPositive ? 'Positive' : 'Negative';
  const confidencePct = (prediction.confidence * 100).toFixed(2);
  const certaintyBand = getCertaintyBand(prediction.confidence);

  async function handleCopySummary() {
    const summary = [
      `Verdict: ${verdictLabel} (${confidencePct}% confidence)`,
      `Probabilities: Positive ${(prediction.probabilities.positive * 100).toFixed(2)}% | Negative ${(prediction.probabilities.negative * 100).toFixed(2)}%`,
      `Model: ${prediction.model_display_name} (${prediction.model_id}) on ${prediction.device.toUpperCase()}`,
      `Latency: ${prediction.inference_time_ms.toFixed(2)} ms | Tokens: ${prediction.token_count}/${prediction.max_length}${prediction.truncated ? ' (truncated)' : ''}`,
      `Review: "${reviewText.slice(0, 180)}${reviewText.length > 180 ? '…' : ''}"`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
  }

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="bento-card__label">Sentiment Verdict</span>
        <span className={`verdict-pill verdict-pill--${isPositive ? 'positive' : 'negative'}`}>
          {isPositive ? (
            <ThumbsUp size={12} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <ThumbsDown size={12} strokeWidth={2.2} aria-hidden="true" />
          )}
          <span>Class {prediction.label_id}</span>
        </span>
      </div>

      <div className="verdict-header-row">
        <div className="verdict-identity">
          <span
            className={`verdict-icon-tile verdict-icon-tile--${isPositive ? 'positive' : 'negative'}`}
            aria-hidden="true"
          >
            {isPositive ? (
              <ThumbsUp size={22} strokeWidth={2} />
            ) : (
              <ThumbsDown size={22} strokeWidth={2} />
            )}
          </span>
          <div>
            <h2 className={`verdict-title verdict-title--${isPositive ? 'positive' : 'negative'}`}>
              {verdictLabel}
            </h2>
            <div className="verdict-certainty">{certaintyBand}</div>
          </div>
        </div>

        <div className="verdict-kpi">
          <div className="verdict-kpi__value">{confidencePct}%</div>
          <div className="verdict-kpi__sub">Softmax confidence</div>
        </div>
      </div>

      <div className="verdict-footer">
        <span className="mono" style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
          {prediction.model_display_name} · {prediction.device.toUpperCase()}
        </span>
        <button
          type="button"
          className="studio-btn studio-btn--subtle"
          onClick={() => void handleCopySummary()}
        >
          {copied ? (
            <>
              <Check size={13} strokeWidth={2.2} aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={13} strokeWidth={1.9} aria-hidden="true" />
              <span>Copy summary</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
