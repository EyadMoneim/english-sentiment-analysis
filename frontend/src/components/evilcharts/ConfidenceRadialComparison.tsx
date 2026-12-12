'use client';

import { useState } from 'react';
import { EChartsRadialChart } from '@/components/evilcharts/charts/echarts-radial-chart';
import type { ChartConfig } from '@/components/evilcharts/ui/echarts-chart';
import type { ConfidenceRadialRow } from '@/components/evilcharts/sentimentChartData';
import '@/components/evilcharts/evilcharts.css';

interface ConfidenceRadialComparisonProps {
  rows: readonly ConfidenceRadialRow[];
  chartData: Array<{ runKey: string; confidence: number }>;
  chartConfig: ChartConfig;
  spreadPp: number;
  animationKey?: string | number;
}

/**
 * Multi-ring concentric EvilCharts `EChartsRadialChart` comparing saved runs
 * on a shared 0–100% scale. Clickable rings synchronize with the adjacent
 * model breakdown list, and hover tooltips report exact per-run percentages.
 */
export function ConfidenceRadialComparison({
  rows,
  chartData,
  chartConfig,
  spreadPp,
  animationKey,
}: ConfidenceRadialComparisonProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  if (rows.length === 0) return null;

  const activeRow = selectedKey ? rows.find((r) => r.key === selectedKey) ?? null : null;
  const barSize =
    rows.length >= 6
      ? 7
      : rows.length === 5
        ? 8
        : rows.length === 4
          ? 10
          : rows.length === 3
            ? 12
            : 14;
  const innerRadius =
    rows.length >= 6
      ? '30%'
      : rows.length === 5
        ? '34%'
        : rows.length === 4
          ? '38%'
          : '44%';

  return (
    <div className="ec-radial-compare">
      <div className="ec-radial-compare__stage">
        <EChartsRadialChart
          key={animationKey}
          data={chartData}
          config={chartConfig}
          nameKey="runKey"
          max={100}
          innerRadius={innerRadius}
          outerRadius="98%"
          className="h-full w-full"
          onSelectionChange={(sel) => setSelectedKey(sel?.dataKey ?? null)}
        >
          <EChartsRadialChart.Tooltip />
          <EChartsRadialChart.RadialBar
            dataKey="confidence"
            barSize={barSize}
            cornerRadius={6}
            showBackground
            isClickable
          />
        </EChartsRadialChart>

        <div className="ec-radial-compare__center">
          <span className="ec-radial-compare__center-val">
            {activeRow ? `${activeRow.confidencePct.toFixed(2)}%` : `${spreadPp.toFixed(2)} pp`}
          </span>
          <span className="ec-radial-compare__center-sub">
            {activeRow ? activeRow.modelName : 'Spread'}
          </span>
        </div>
      </div>

      <div className="ec-radial-compare__list">
        {rows.map((row) => {
          const isSelected = selectedKey === row.key;
          const isDimmed = selectedKey !== null && !isSelected;
          return (
            <div
              key={row.key}
              className={`ec-radial-compare__row${isSelected ? ' is-selected' : ''}${
                isDimmed ? ' is-dimmed' : ''
              }`}
            >
              <span
                className="ec-radial-compare__ring-dot"
                style={{ backgroundColor: row.color }}
                aria-hidden="true"
              />
              <div className="ec-radial-compare__name">
                <span className="ec-radial-compare__title">
                  {row.indexLabel} · {row.modelName}
                </span>
                <span className="ec-radial-compare__sub">
                  <span
                    className={`polarity-dot polarity-dot--${row.verdictLabel}`}
                    aria-hidden="true"
                  />
                  <span>{row.verdictLabel === 'positive' ? 'Positive' : 'Negative'}</span>
                </span>
              </div>
              <span className="ec-radial-compare__val">{row.confidencePct.toFixed(2)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
