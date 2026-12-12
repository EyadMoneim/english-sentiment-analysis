'use client';

import { useMemo, type CSSProperties } from 'react';
import {
  EChartsRadialChart,
  type ChartConfig,
} from '@/components/evilcharts/charts/echarts-radial-chart';
import type { BudgetRadialItem } from '@/components/evilcharts/sentimentChartData';
import '@/components/evilcharts/evilcharts.css';

export interface EChartsBudgetRadialChartProps {
  items: readonly BudgetRadialItem[];
  /** Optional separate breakdown rows (used in single-gauge mode to show used/remaining/words). */
  breakdownRows?: readonly BudgetRadialItem[];
  /** Single-gauge layout puts one larger gauge beside its breakdown rows. */
  singleMode?: boolean;
  /** Gauge diameter in px. */
  gaugeSize?: number;
  /** Bar stroke width in px. */
  barSize?: number;
  /** Hide the breakdown rows below the gauges when only gauges are needed. */
  showBreakdown?: boolean;
  /** Key that cleanly re-arms the ECharts radial sweep when data selection changes. */
  animationKey?: string | number;
  className?: string;
}

/**
 * Sentiment Studio production adaptation of EvilCharts' `budget-echarts-radial-chart`
 * block. Uses the installed `EChartsRadialChart` primitive with theme-token colors
 * and zero hardcoded demo data.
 */
export function EChartsBudgetRadialChart({
  items,
  breakdownRows,
  singleMode = false,
  gaugeSize,
  barSize = 8,
  showBreakdown = true,
  animationKey,
  className = '',
}: EChartsBudgetRadialChartProps) {
  const chartConfig = useMemo<ChartConfig>(() => {
    const cfg: ChartConfig = {};
    for (const item of items) {
      cfg[item.key] = {
        label: item.label,
        colors: { light: [item.color], dark: [item.color] },
      };
    }
    return cfg;
  }, [items]);

  const rows = breakdownRows ?? items;
  const resolvedGaugeSize = gaugeSize ?? (singleMode ? 112 : 84);
  const cols = items.length >= 5 ? 3 : Math.max(1, Math.min(4, items.length));

  if (items.length === 0) {
    return null;
  }

  return (
    <div className={`ec-budget-block ${className}`.trim()}>
      <div
        className={`ec-budget-gauges${singleMode ? ' ec-budget-gauges--single' : ''}`}
        style={
          {
            '--ec-gauge-cols': cols,
            '--ec-gauge-size': `${resolvedGaugeSize}px`,
          } as CSSProperties
        }
      >
        {items.map((item) => {
          const clamped = Number.isFinite(item.percent)
            ? Math.max(0, Math.min(100, item.percent))
            : 0;
          return (
            <div key={item.key} className="ec-budget-gauge-tile">
              <div
                className="ec-budget-gauge-ring"
                role="progressbar"
                aria-label={item.label}
                aria-valuenow={Math.round(clamped)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={`${item.label}: ${item.valueText} (${clamped.toFixed(0)}%)`}
              >
                <EChartsRadialChart
                  key={`${item.key}-${animationKey ?? ''}`}
                  data={[{ name: item.key, value: clamped }]}
                  config={chartConfig}
                  nameKey="name"
                  max={100}
                  innerRadius="68%"
                  outerRadius="100%"
                  className="h-full w-full"
                >
                  <EChartsRadialChart.Tooltip />
                  <EChartsRadialChart.RadialBar
                    dataKey="value"
                    barSize={barSize}
                    cornerRadius={6}
                    showBackground
                  />
                </EChartsRadialChart>

                <div className="ec-budget-gauge-ring__center">
                  <span className="ec-budget-gauge-ring__pct">
                    {clamped >= 10 || clamped === 0
                      ? `${Math.round(clamped)}%`
                      : `${clamped.toFixed(1)}%`}
                  </span>
                  {singleMode && item.caption ? (
                    <span className="ec-budget-gauge-ring__sub mono">{item.caption}</span>
                  ) : null}
                </div>
              </div>

              {!singleMode ? (
                <>
                  <span className="ec-budget-gauge-tile__label" title={item.label}>
                    {item.shortLabel ?? item.label}
                  </span>
                  {item.caption ? (
                    <span className="ec-budget-gauge-tile__cap">{item.caption}</span>
                  ) : null}
                </>
              ) : null}
            </div>
          );
        })}

        {singleMode && showBreakdown ? (
          <div className="ec-budget-list">
            {rows.map((row) => (
              <div key={row.key} className="ec-budget-row">
                <span
                  className="ec-budget-row__swatch"
                  style={{ backgroundColor: row.color }}
                  aria-hidden="true"
                />
                <span className="ec-budget-row__label">{row.label}</span>
                {row.badge ? <span className="ec-budget-row__badge">{row.badge}</span> : null}
                <span className="ec-budget-row__right">{row.valueText}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {!singleMode && showBreakdown ? (
        <div className="ec-budget-list">
          {rows.map((row) => (
            <div key={row.key} className="ec-budget-row">
              <span
                className="ec-budget-row__swatch"
                style={{ backgroundColor: row.color }}
                aria-hidden="true"
              />
              <span className="ec-budget-row__pct">{Math.round(row.percent)}%</span>
              <span className="ec-budget-row__label" title={row.label}>
                {row.label}
              </span>
              {row.badge ? <span className="ec-budget-row__badge">{row.badge}</span> : null}
              <span className="ec-budget-row__right">{row.valueText}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
