'use client';

import { useMemo, useState } from 'react';
import {
  EChartsPieChart,
  type ChartConfig,
} from '@/components/evilcharts/charts/echarts-pie-chart';
import type { MarketShareSlice } from '@/components/evilcharts/sentimentChartData';
import '@/components/evilcharts/evilcharts.css';

export interface EChartsMarketSharePieChartProps {
  slices: readonly MarketShareSlice[];
  centerValue: string;
  centerLabel: string;
  centerAccent?: 'default' | 'purple';
  layout?: 'stacked' | 'horizontal' | 'compact';
  legendColumns?: 1 | 2;
  /** Disable ECharts draw-in animation when reduced motion is active or view is settled. */
  animate?: boolean;
  /** Key that cleanly re-arms the pie expansion when active data changes. */
  animationKey?: string | number;
  className?: string;
}

/**
 * Sentiment Studio production adaptation of EvilCharts' `market-share-echarts-pie-chart`
 * block. Renders an interactive clickable ECharts donut with synchronized center metric,
 * hover tooltip, and clickable legend using live theme tokens.
 */
export function EChartsMarketSharePieChart({
  slices,
  centerValue,
  centerLabel,
  centerAccent = 'default',
  layout = 'horizontal',
  legendColumns = 1,
  animate = true,
  animationKey,
  className = '',
}: EChartsMarketSharePieChartProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const nonZeroSlices = useMemo(
    () => slices.filter((s) => Number.isFinite(s.value) && s.value > 0),
    [slices],
  );

  // Reverse order so primary slices sweep cleanly clockwise from 12 o'clock
  const chartData = useMemo(
    () =>
      [...nonZeroSlices].reverse().map((s) => ({
        sector: s.key,
        value: s.value,
      })),
    [nonZeroSlices],
  );

  const chartConfig = useMemo<ChartConfig>(() => {
    const cfg: ChartConfig = {};
    for (const s of slices) {
      cfg[s.key] = {
        label: s.label,
        colors: { light: [s.color], dark: [s.color] },
      };
    }
    return cfg;
  }, [slices]);

  const activeSlice = selected ? slices.find((s) => s.key === selected) ?? null : null;
  const displayedCenterVal = activeSlice ? activeSlice.valueText : centerValue;
  const displayedCenterLabel = activeSlice ? activeSlice.label : centerLabel;

  const isCompact = layout === 'compact';
  const paddingAngle = nonZeroSlices.length > 1 ? (isCompact ? 2 : 3) : 0;

  return (
    <div
      className={`ec-pie-block${
        layout === 'horizontal'
          ? ' ec-pie-block--horizontal'
          : layout === 'compact'
            ? ' ec-pie-block--compact'
            : ''
      } ${className}`.trim()}
    >
      <div className="ec-pie-block__stage">
        {chartData.length > 0 ? (
          <EChartsPieChart
            key={animationKey}
            data={chartData}
            config={chartConfig}
            dataKey="value"
            nameKey="sector"
            animation={animate}
            className="h-full w-full"
            selectedSector={selected}
            onSelectionChange={(selection) => setSelected(selection?.dataKey ?? null)}
          >
            <EChartsPieChart.Tooltip />
            <EChartsPieChart.Pie
              isClickable={nonZeroSlices.length > 1}
              innerRadius={isCompact ? '64%' : '62%'}
              outerRadius={isCompact ? '96%' : '94%'}
              cornerRadius={isCompact ? 3 : 5}
              paddingAngle={paddingAngle}
              startAngle={90}
              endAngle={-270}
            />
          </EChartsPieChart>
        ) : null}

        <div className="ec-pie-block__center">
          <span
            className={`ec-pie-block__center-val${
              centerAccent === 'purple' && !activeSlice ? ' ec-pie-block__center-val--purple' : ''
            }`}
          >
            {displayedCenterVal}
          </span>
          <span className="ec-pie-block__center-label">{displayedCenterLabel}</span>
        </div>
      </div>

      <div
        className={`ec-pie-block__legend${
          legendColumns === 2 ? ' ec-pie-block__legend--grid' : ''
        }`}
      >
        {slices.map((slice) => {
          const isSelected = selected === slice.key;
          const isDimmed = selected !== null && !isSelected;
          return (
            <button
              key={slice.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelected((prev) => (prev === slice.key ? null : slice.key))}
              className={`ec-pie-legend-row${isSelected ? ' is-selected' : ''}${
                isDimmed ? ' is-dimmed' : ''
              }`}
            >
              <span
                className="ec-pie-legend-row__swatch"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <span className="ec-pie-legend-row__meta">
                <span className="ec-pie-legend-row__label">{slice.label}</span>
                {slice.sublabel ? (
                  <span className="ec-pie-legend-row__sub mono">{slice.sublabel}</span>
                ) : null}
              </span>
              <span className="ec-pie-legend-row__val">{slice.valueText}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
