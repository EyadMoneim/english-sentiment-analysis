import { useMemo } from 'react';
import type { PredictResponse } from '../../../types/sentiment';
import { EChartsMarketSharePieChart } from '../../evilcharts/blocks/market-share-echarts-pie-chart';
import { buildProbabilityPie } from '../../evilcharts/sentimentChartData';

interface ProbabilityChartCardProps {
  prediction: PredictResponse;
  animate?: boolean;
  animationKey?: string | number;
}

export function ProbabilityChartCard({
  prediction,
  animate = true,
  animationKey,
}: ProbabilityChartCardProps) {
  const { slices, marginPct } = useMemo(() => buildProbabilityPie(prediction), [prediction]);

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="studio-card-heading">Probability distribution</span>
        <span className="studio-muted mono">Softmax split · |P+ − P−|</span>
      </div>

      <EChartsMarketSharePieChart
        slices={slices}
        centerValue={`${marginPct.toFixed(2)} pp`}
        centerLabel="Class margin"
        centerAccent="purple"
        layout="horizontal"
        animate={animate}
        animationKey={animationKey}
      />
    </div>
  );
}
