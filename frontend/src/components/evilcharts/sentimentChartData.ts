import type { ChartConfig } from '@/components/evilcharts/ui/echarts-chart';
import type { DISTILBERT_EVAL } from '@/data/modelSpecs';
import type { ModelInfo, PredictResponse, SessionRunRecord } from '@/types/sentiment';
import { resolveModelMetadata } from '@/utils/modelMetadata';

/**
 * Pure data transformations & theme-token color configs for EvilCharts.
 * Every color references Sentiment Studio's CSS custom properties directly so
 * Dark and Light themes update automatically without hardcoded palettes.
 */

export const STUDIO_PURPLE_SERIES_TOKENS = [
  'var(--accent-purple)',
  'var(--accent-purple-ink)',
  'var(--accent-purple-chart-secondary)',
  'var(--accent-purple-fill)',
  'var(--accent-purple-hover)',
  'var(--accent-purple-border)',
] as const;

export interface BudgetRadialItem {
  key: string;
  label: string;
  shortLabel?: string;
  /** Percentage 0–100 used to sweep the radial gauge against max={100}. */
  percent: number;
  /** Human-readable right-hand value (e.g. "41 / 128 tok" or "89.60%"). */
  valueText: string;
  /** Optional caption shown under the mini gauge (e.g. "Cap 128"). */
  caption?: string;
  /** Optional warning badge (e.g. "Truncated"). */
  badge?: string;
  /** Theme-token CSS color string (e.g. var(--accent-purple) or var(--warn-ink)). */
  color: string;
}

export interface MarketShareSlice {
  key: string;
  label: string;
  sublabel?: string;
  value: number;
  valueText: string;
  color: string;
}

export interface ConfidenceRadialRow {
  key: string;
  indexLabel: string;
  modelName: string;
  verdictLabel: 'positive' | 'negative';
  confidencePct: number;
  color: string;
}

/* ---------- 1. Analysis Results Transformations ---------- */

export function buildVerdictConfidenceGauge(prediction: PredictResponse): {
  data: Array<{ key: string; value: number }>;
  config: ChartConfig;
  confidencePct: number;
} {
  const isPositive = prediction.label === 'positive';
  const confidencePct = Number.isFinite(prediction.confidence)
    ? Math.max(0, Math.min(100, prediction.confidence * 100))
    : 0;
  const token = isPositive ? 'var(--verdict-positive)' : 'var(--verdict-negative)';

  return {
    data: [{ key: 'confidence', value: Number(confidencePct.toFixed(2)) }],
    config: {
      confidence: {
        label: isPositive ? 'Positive confidence' : 'Negative confidence',
        colors: { light: [token], dark: [token] },
      },
    },
    confidencePct,
  };
}

export function buildProbabilityPie(prediction: PredictResponse): {
  slices: MarketShareSlice[];
  marginPct: number;
} {
  const rawPos = Number.isFinite(prediction.probabilities.positive)
    ? Math.max(0, Math.min(1, prediction.probabilities.positive))
    : 0;
  const rawNeg = Number.isFinite(prediction.probabilities.negative)
    ? Math.max(0, Math.min(1, prediction.probabilities.negative))
    : 0;
  const posPct = rawPos * 100;
  const negPct = rawNeg * 100;
  const marginPct = Math.abs(posPct - negPct);

  return {
    slices: [
      {
        key: 'positive',
        label: 'Positive',
        sublabel: 'Class 1',
        value: Number(posPct.toFixed(2)),
        valueText: `${posPct.toFixed(2)}%`,
        color: 'var(--verdict-positive)',
      },
      {
        key: 'negative',
        label: 'Negative',
        sublabel: 'Class 0',
        value: Number(negPct.toFixed(2)),
        valueText: `${negPct.toFixed(2)}%`,
        color: 'var(--verdict-negative)',
      },
    ],
    marginPct,
  };
}

export function buildTokenBudgetSingle(
  prediction: PredictResponse,
  reviewText: string,
): {
  gaugeItem: BudgetRadialItem;
  breakdownRows: BudgetRadialItem[];
  utilizationPct: number;
} {
  const safeMax = Math.max(1, prediction.max_length);
  const safeCount = Math.max(0, prediction.token_count);
  const utilizationPct = Math.min(100, (safeCount / safeMax) * 100);
  const remaining = Math.max(0, safeMax - safeCount);
  const words = reviewText.trim() ? reviewText.trim().split(/\s+/).length : 0;
  const fillColor = prediction.truncated ? 'var(--warn-ink)' : 'var(--accent-purple)';

  const gaugeItem: BudgetRadialItem = {
    key: 'tokens_used',
    label: 'Used tokens',
    shortLabel: `${safeCount} / ${safeMax}`,
    percent: Number(utilizationPct.toFixed(1)),
    valueText: `${safeCount} / ${safeMax} tok`,
    caption: `Cap ${safeMax}`,
    badge: prediction.truncated ? 'Truncated' : undefined,
    color: fillColor,
  };

  const breakdownRows: BudgetRadialItem[] = [
    {
      key: 'used',
      label: 'Encoded tokens',
      percent: Math.round(utilizationPct),
      valueText: `${safeCount} / ${safeMax}`,
      color: fillColor,
    },
    {
      key: 'remaining',
      label: prediction.truncated ? 'Window headroom' : 'Remaining window',
      percent: Math.max(0, 100 - Math.round(utilizationPct)),
      valueText: prediction.truncated ? '0 tok left' : `${remaining} tok`,
      color: 'var(--border-strong)',
    },
    {
      key: 'input',
      label: `${words.toLocaleString()} words`,
      percent: Math.round(utilizationPct),
      valueText: `${reviewText.length.toLocaleString()} chars`,
      color: 'var(--accent-purple-ink)',
    },
  ];

  return { gaugeItem, breakdownRows, utilizationPct };
}

/* ---------- 2. Model Comparison Transformations ---------- */

export function buildComparisonConfidenceRadials(
  runs: readonly SessionRunRecord[],
  backendModels: readonly ModelInfo[],
): {
  rows: ConfidenceRadialRow[];
  chartData: Array<{ runKey: string; confidence: number }>;
  chartConfig: ChartConfig;
  spreadPp: number;
} {
  const rows: ConfidenceRadialRow[] = runs.map((run, idx) => {
    const meta = resolveModelMetadata(run.prediction, backendModels);
    const pct = Number.isFinite(run.prediction.confidence)
      ? Math.max(0, Math.min(100, run.prediction.confidence * 100))
      : 0;
    return {
      key: `run_${idx + 1}`,
      indexLabel: String(idx + 1).padStart(2, '0'),
      modelName: meta.displayName,
      verdictLabel: run.prediction.label,
      confidencePct: Number(pct.toFixed(2)),
      color: STUDIO_PURPLE_SERIES_TOKENS[idx % STUDIO_PURPLE_SERIES_TOKENS.length],
    };
  });

  // Reverse so Run 01 sits on the outermost ring for crisp visual hierarchy
  const chartData = [...rows].reverse().map((row) => ({
    runKey: row.key,
    confidence: row.confidencePct,
  }));

  const chartConfig: ChartConfig = {};
  for (const row of rows) {
    chartConfig[row.key] = {
      label: `${row.indexLabel} · ${row.modelName}`,
      colors: { light: [row.color], dark: [row.color] },
    };
  }

  const values = rows.map((r) => r.confidencePct);
  const spreadPp = values.length > 0 ? Math.max(...values) - Math.min(...values) : 0;

  return { rows, chartData, chartConfig, spreadPp };
}

export function buildComparisonTokenBudgets(
  runs: readonly SessionRunRecord[],
  backendModels: readonly ModelInfo[],
): BudgetRadialItem[] {
  return runs.map((run, idx) => {
    const meta = resolveModelMetadata(run.prediction, backendModels);
    const safeMax = Math.max(1, run.prediction.max_length);
    const safeCount = Math.max(0, run.prediction.token_count);
    const pct = Math.min(100, (safeCount / safeMax) * 100);
    const indexLabel = String(idx + 1).padStart(2, '0');
    const color = run.prediction.truncated
      ? 'var(--warn-ink)'
      : STUDIO_PURPLE_SERIES_TOKENS[idx % STUDIO_PURPLE_SERIES_TOKENS.length];

    return {
      key: `tok_${run.id}`,
      label: `${indexLabel} · ${meta.displayName}`,
      shortLabel: `${indexLabel} ${meta.displayName}`,
      percent: Number(pct.toFixed(1)),
      valueText: `${safeCount} / ${safeMax}`,
      caption: `Cap ${safeMax}`,
      badge: run.prediction.truncated ? 'Truncated' : undefined,
      color,
    };
  });
}

export function buildComparisonPolarityPie(runs: readonly SessionRunRecord[]): {
  slices: MarketShareSlice[];
  positiveCount: number;
  negativeCount: number;
} {
  const positiveCount = runs.filter((r) => r.prediction.label === 'positive').length;
  const negativeCount = runs.length - positiveCount;
  const total = Math.max(1, runs.length);

  const slices: MarketShareSlice[] = [];
  if (positiveCount > 0) {
    slices.push({
      key: 'positive',
      label: 'Positive',
      sublabel: `${Math.round((positiveCount / total) * 100)}%`,
      value: positiveCount,
      valueText: `${positiveCount} Pos`,
      color: 'var(--verdict-positive)',
    });
  }
  if (negativeCount > 0) {
    slices.push({
      key: 'negative',
      label: 'Negative',
      sublabel: `${Math.round((negativeCount / total) * 100)}%`,
      value: negativeCount,
      valueText: `${negativeCount} Neg`,
      color: 'var(--verdict-negative)',
    });
  }

  return { slices, positiveCount, negativeCount };
}

/* ---------- 3. Model Specs Modal (Verified DistilBERT IMDB Data) ---------- */

export function buildVerifiedEvalBudgets(
  evalData: typeof DISTILBERT_EVAL,
): BudgetRadialItem[] {
  const { testMetrics } = evalData;
  return [
    {
      key: 'accuracy',
      label: 'Test Accuracy',
      shortLabel: 'Accuracy',
      percent: Number((testMetrics.accuracy * 100).toFixed(2)),
      valueText: `${(testMetrics.accuracy * 100).toFixed(2)}%`,
      caption: `${(testMetrics.accuracy * 100).toFixed(2)}%`,
      color: 'var(--accent-purple)',
    },
    {
      key: 'f1',
      label: 'Test F1 Score',
      shortLabel: 'F1 Score',
      percent: Number((testMetrics.f1 * 100).toFixed(2)),
      valueText: `${(testMetrics.f1 * 100).toFixed(2)}%`,
      caption: `${(testMetrics.f1 * 100).toFixed(2)}%`,
      color: 'var(--accent-purple-ink)',
    },
    {
      key: 'precision',
      label: 'Precision',
      shortLabel: 'Precision',
      percent: Number((testMetrics.precision * 100).toFixed(2)),
      valueText: `${(testMetrics.precision * 100).toFixed(2)}%`,
      caption: `${(testMetrics.precision * 100).toFixed(2)}%`,
      color: 'var(--accent-purple-chart-secondary)',
    },
    {
      key: 'recall',
      label: 'Recall',
      shortLabel: 'Recall',
      percent: Number((testMetrics.recall * 100).toFixed(2)),
      valueText: `${(testMetrics.recall * 100).toFixed(2)}%`,
      caption: `${(testMetrics.recall * 100).toFixed(2)}%`,
      color: 'var(--accent-purple-fill)',
    },
  ];
}

export function buildConfusionMatrixPie(evalData: typeof DISTILBERT_EVAL): {
  slices: MarketShareSlice[];
  total: number;
} {
  const { tp, tn, fp, fn } = evalData.confusionMatrix;
  const total = tp + tn + fp + fn;
  const pct = (v: number) => `${((v / Math.max(1, total)) * 100).toFixed(1)}%`;

  return {
    total,
    slices: [
      {
        key: 'tp',
        label: 'True Positive',
        sublabel: pct(tp),
        value: tp,
        valueText: tp.toLocaleString(),
        color: 'var(--verdict-positive)',
      },
      {
        key: 'tn',
        label: 'True Negative',
        sublabel: pct(tn),
        value: tn,
        valueText: tn.toLocaleString(),
        color: 'var(--accent-purple)',
      },
      {
        key: 'fp',
        label: 'False Positive',
        sublabel: pct(fp),
        value: fp,
        valueText: fp.toLocaleString(),
        color: 'var(--verdict-negative)',
      },
      {
        key: 'fn',
        label: 'False Negative',
        sublabel: pct(fn),
        value: fn,
        valueText: fn.toLocaleString(),
        color: 'var(--warn-ink)',
      },
    ],
  };
}
