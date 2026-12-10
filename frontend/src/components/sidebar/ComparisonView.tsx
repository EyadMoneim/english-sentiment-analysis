import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  PanelLeft,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { SessionRunRecord } from '../../types/sentiment';

interface ComparisonViewProps {
  runs: SessionRunRecord[];
  onBackToAnalysis: () => void;
  onOpenSidebar: () => void;
  onInspectRun: (run: SessionRunRecord) => void;
  onRemoveFromComparison: (id: string) => void;
}

export function ComparisonView({
  runs,
  onBackToAnalysis,
  onOpenSidebar,
  onInspectRun,
  onRemoveFromComparison,
}: ComparisonViewProps) {
  if (runs.length < 2) {
    return (
      <section className="compare-stage" aria-label="Local run comparison">
        <div className="compare-header">
          <div>
            <h1 className="compare-title">Local Run Comparison</h1>
            <p className="compare-subtitle">
              Side-by-side analysis powered purely by locally persisted session results.
            </p>
          </div>
          <button type="button" className="studio-btn" onClick={onBackToAnalysis}>
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Back to Analysis</span>
          </button>
        </div>

        <div className="compare-empty-state">
          <h2>Select at least 2 saved runs to compare</h2>
          <p>
            Open the Session Sidebar and check 2 to 4 saved analyses to compare their verdicts,
            probabilities, latency, and token utilization locally with zero backend requests.
          </p>
          <div className="results-toolbar__actions">
            <button type="button" className="studio-btn studio-btn--primary" onClick={onOpenSidebar}>
              <PanelLeft size={14} strokeWidth={1.9} aria-hidden="true" />
              <span>Open Sidebar</span>
            </button>
            <button type="button" className="studio-btn" onClick={onBackToAnalysis}>
              Back to Analysis
            </button>
          </div>
        </div>
      </section>
    );
  }

  const positiveCount = runs.filter((r) => r.prediction.label === 'positive').length;
  const negativeCount = runs.length - positiveCount;
  const highestConfidence = runs.reduce((best, cur) =>
    cur.prediction.confidence > best.prediction.confidence ? cur : best,
  );
  const fastestRun = runs.reduce((best, cur) =>
    cur.prediction.inference_time_ms < best.prediction.inference_time_ms ? cur : best,
  );
  const maxLatency = Math.max(0.1, ...runs.map((r) => r.prediction.inference_time_ms));
  const consensusText =
    positiveCount === runs.length
      ? 'All Positive'
      : negativeCount === runs.length
        ? 'All Negative'
        : 'Divergent polarity';

  return (
    <section className="compare-stage" aria-label="Local run comparison">
      <div className="compare-header">
        <div>
          <h1 className="compare-title">Local Run Comparison ({runs.length} runs)</h1>
          <p className="compare-subtitle">
            {consensusText} · Computed strictly from local session records (0 backend requests)
          </p>
        </div>

        <div className="results-toolbar__actions">
          <button type="button" className="studio-btn" onClick={onOpenSidebar}>
            <PanelLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Edit Selection</span>
          </button>
          <button type="button" className="studio-btn studio-btn--primary" onClick={onBackToAnalysis}>
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Back to Analysis</span>
          </button>
        </div>
      </div>

      {/* Agreement Summary Strip */}
      <div className="compare-summary-strip">
        <div className="compare-stat-card">
          <span className="compare-stat-card__label">Polarity Split</span>
          <div className="compare-split-pills">
            {positiveCount > 0 ? (
              <span className="verdict-pill verdict-pill--positive">
                <ThumbsUp size={11} strokeWidth={2.2} aria-hidden="true" />
                <span>{positiveCount} Positive</span>
              </span>
            ) : null}
            {negativeCount > 0 ? (
              <span className="verdict-pill verdict-pill--negative">
                <ThumbsDown size={11} strokeWidth={2.2} aria-hidden="true" />
                <span>{negativeCount} Negative</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="compare-stat-card">
          <span className="compare-stat-card__label">Highest Confidence</span>
          <span className="compare-stat-card__val">
            {(highestConfidence.prediction.confidence * 100).toFixed(2)}%
          </span>
        </div>

        <div className="compare-stat-card">
          <span className="compare-stat-card__label">Fastest Real Latency</span>
          <span className="compare-stat-card__val">
            {fastestRun.prediction.inference_time_ms.toFixed(2)} ms
          </span>
        </div>

        <div className="compare-stat-card">
          <span className="compare-stat-card__label">Truncated Runs</span>
          <span className="compare-stat-card__val">
            {runs.filter((r) => r.prediction.truncated).length} / {runs.length}
          </span>
        </div>
      </div>

      {/* Purple Comparison Charts */}
      <div className="compare-charts-grid">
        <div className="compare-chart-card">
          <h2 className="compare-chart-card__title">Confidence (%)</h2>
          <div className="compare-bar-list">
            {runs.map((run, idx) => {
              const pct = run.prediction.confidence * 100;
              const isBest = run.id === highestConfidence.id;
              return (
                <div key={run.id} className="compare-bar-item">
                  <div className="compare-bar-item__head">
                    <span className="compare-bar-item__label">
                      <span
                        className={`polarity-dot polarity-dot--${run.prediction.label}`}
                        aria-hidden="true"
                      />
                      <span>
                        Run #{idx + 1} · {run.text.slice(0, 26)}
                      </span>
                    </span>
                    <span className="compare-bar-item__val">{pct.toFixed(2)}%</span>
                  </div>
                  <div className="chart-track">
                    <div
                      className={`chart-fill ${isBest ? 'chart-fill--primary' : 'chart-fill--secondary'}`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="compare-chart-card">
          <h2 className="compare-chart-card__title">Real Inference Latency (ms)</h2>
          <div className="compare-bar-list">
            {runs.map((run, idx) => {
              const widthPct = (run.prediction.inference_time_ms / maxLatency) * 100;
              const isFastest = run.id === fastestRun.id;
              return (
                <div key={run.id} className="compare-bar-item">
                  <div className="compare-bar-item__head">
                    <span className="compare-bar-item__label">
                      <span>Run #{idx + 1}</span>
                      <span className="mono" style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                        ({run.prediction.device.toUpperCase()})
                      </span>
                    </span>
                    <span className="compare-bar-item__val">
                      {run.prediction.inference_time_ms.toFixed(2)} ms
                    </span>
                  </div>
                  <div className="chart-track">
                    <div
                      className={`chart-fill ${isFastest ? 'chart-fill--primary' : 'chart-fill--secondary'}`}
                      style={{ width: `${Math.max(4, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="compare-chart-card">
          <h2 className="compare-chart-card__title">Token Window Usage (/128)</h2>
          <div className="compare-bar-list">
            {runs.map((run, idx) => {
              const ratio = Math.min(
                100,
                (run.prediction.token_count / Math.max(1, run.prediction.max_length)) * 100,
              );
              return (
                <div key={run.id} className="compare-bar-item">
                  <div className="compare-bar-item__head">
                    <span className="compare-bar-item__label">
                      <span>Run #{idx + 1}</span>
                      {run.prediction.truncated ? (
                        <AlertTriangle
                          size={12}
                          strokeWidth={2}
                          style={{ color: 'var(--warn-ink)', flex: 'none' }}
                          aria-label="Truncated"
                        />
                      ) : null}
                    </span>
                    <span className="compare-bar-item__val">
                      {run.prediction.token_count} / {run.prediction.max_length}
                    </span>
                  </div>
                  <div className="chart-track">
                    <div
                      className={`chart-fill ${run.prediction.truncated ? 'chart-fill--primary' : 'chart-fill--secondary'}`}
                      style={{ width: `${Math.max(3, ratio)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Side-by-Side Run Cards */}
      <div className="compare-cards-grid">
        {runs.map((run, idx) => {
          const isPositive = run.prediction.label === 'positive';
          const isCached = run.prediction.model_load_time_ms === 0;

          return (
            <article key={run.id} className="compare-run-card">
              <div className="compare-run-card__head">
                <span className="tag-pill">
                  Run #{idx + 1} · {run.prediction.model_display_name}
                </span>

                <span className={`verdict-pill verdict-pill--${isPositive ? 'positive' : 'negative'}`}>
                  {isPositive ? (
                    <ThumbsUp size={11} strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <ThumbsDown size={11} strokeWidth={2.2} aria-hidden="true" />
                  )}
                  <span>{isPositive ? 'Positive' : 'Negative'}</span>
                </span>
              </div>

              <p className="compare-run-card__excerpt">{run.text}</p>

              <dl className="meta-kv-list">
                <div className="meta-kv">
                  <dt>Confidence</dt>
                  <dd>{(run.prediction.confidence * 100).toFixed(2)}%</dd>
                </div>
                <div className="meta-kv">
                  <dt>Probabilities (+ / −)</dt>
                  <dd>
                    {(run.prediction.probabilities.positive * 100).toFixed(1)}% /{' '}
                    {(run.prediction.probabilities.negative * 100).toFixed(1)}%
                  </dd>
                </div>
                <div className="meta-kv">
                  <dt>Latency</dt>
                  <dd>{run.prediction.inference_time_ms.toFixed(2)} ms</dd>
                </div>
                <div className="meta-kv">
                  <dt>Model load</dt>
                  <dd>
                    {isCached ? 'Cached' : `${run.prediction.model_load_time_ms.toFixed(1)} ms`}
                  </dd>
                </div>
                <div className="meta-kv">
                  <dt>Tokens</dt>
                  <dd>
                    {run.prediction.token_count} / {run.prediction.max_length}
                    {run.prediction.truncated ? ' (trunc)' : ''}
                  </dd>
                </div>
              </dl>

              <div className="compare-run-card__actions">
                <button
                  type="button"
                  className="studio-btn studio-btn--subtle"
                  onClick={() => onInspectRun(run)}
                >
                  <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Open in Bento</span>
                </button>
                <button
                  type="button"
                  className="studio-btn studio-btn--subtle"
                  onClick={() => onRemoveFromComparison(run.id)}
                  aria-label={`Remove Run #${idx + 1} from comparison`}
                >
                  <X size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
