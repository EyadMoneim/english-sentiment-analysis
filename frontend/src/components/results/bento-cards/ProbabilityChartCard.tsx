import type { PredictResponse } from '../../../types/sentiment';

interface ProbabilityChartCardProps {
  prediction: PredictResponse;
}

export function ProbabilityChartCard({ prediction }: ProbabilityChartCardProps) {
  const posPct = prediction.probabilities.positive * 100;
  const negPct = prediction.probabilities.negative * 100;
  const marginPct = Math.abs(posPct - negPct);
  const posDominant = posPct >= negPct;

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="bento-card__label">Class Probability Split</span>
        <span className="tag-pill tag-pill--purple">Softmax</span>
      </div>

      <div className="prob-list" role="img" aria-label={`Positive ${posPct.toFixed(2)} percent, Negative ${negPct.toFixed(2)} percent`}>
        <div className="prob-row">
          <div className="prob-row__head">
            <span className="prob-row__name">Positive (class 1)</span>
            <span className={`prob-row__val${posDominant ? ' prob-row__val--dominant' : ''}`}>
              {posPct.toFixed(2)}%
            </span>
          </div>
          <div className="chart-track">
            <div
              className={`chart-fill ${posDominant ? 'chart-fill--primary' : 'chart-fill--secondary'}`}
              style={{ width: `${Math.max(1, Math.min(100, posPct))}%` }}
            />
          </div>
        </div>

        <div className="prob-row">
          <div className="prob-row__head">
            <span className="prob-row__name">Negative (class 0)</span>
            <span className={`prob-row__val${!posDominant ? ' prob-row__val--dominant' : ''}`}>
              {negPct.toFixed(2)}%
            </span>
          </div>
          <div className="chart-track">
            <div
              className={`chart-fill ${!posDominant ? 'chart-fill--primary' : 'chart-fill--secondary'}`}
              style={{ width: `${Math.max(1, Math.min(100, negPct))}%` }}
            />
          </div>
        </div>
      </div>

      <div className="prob-margin">
        <span>Class separation margin |P+ − P−|</span>
        <span className="prob-margin__val">{marginPct.toFixed(2)} pp</span>
      </div>
    </div>
  );
}
