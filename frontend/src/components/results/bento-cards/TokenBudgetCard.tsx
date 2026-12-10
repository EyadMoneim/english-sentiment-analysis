import { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { PredictResponse } from '../../../types/sentiment';
import { EChartsBudgetRadialChart } from '../../evilcharts/blocks/budget-echarts-radial-chart';
import { buildTokenBudgetSingle } from '../../evilcharts/sentimentChartData';

interface TokenBudgetCardProps {
  prediction: PredictResponse;
  reviewText: string;
  animate?: boolean;
  animationKey?: string | number;
}

export function TokenBudgetCard({
  prediction,
  reviewText,
  animationKey,
}: TokenBudgetCardProps) {
  const { gaugeItem, breakdownRows, utilizationPct } = useMemo(
    () => buildTokenBudgetSingle(prediction, reviewText),
    [prediction, reviewText],
  );

  return (
    <div className="bento-card studio-tokens">
      <div className="bento-card__top">
        <span className="studio-card-heading">Token budget</span>
        <span
          className={`mono studio-token-status${
            prediction.truncated ? ' studio-token-status--warn' : ''
          }`}
        >
          {prediction.truncated ? 'Truncated' : `${utilizationPct.toFixed(0)}% of ${prediction.max_length}`}
        </span>
      </div>

      <EChartsBudgetRadialChart
        items={[gaugeItem]}
        breakdownRows={breakdownRows}
        singleMode
        gaugeSize={112}
        barSize={10}
        animationKey={animationKey}
      />

      {prediction.truncated ? (
        <div className="token-warn-banner" role="note">
          <AlertTriangle size={14} strokeWidth={2} style={{ flex: 'none' }} aria-hidden="true" />
          <span>Input exceeded {prediction.max_length}-token window and was truncated.</span>
        </div>
      ) : null}
    </div>
  );
}
