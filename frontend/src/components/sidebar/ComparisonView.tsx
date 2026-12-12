import { useMemo, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Info,
  PanelLeft,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  MAX_COMPARISON_RUNS,
  type ModelInfo,
  type SessionRunRecord,
  type VisualEffort,
} from '../../types/sentiment';
import { resolveModelMetadata } from '../../utils/modelMetadata';
import { AnimatedNumber } from '../motion/AnimatedNumber';
import { MagicBentoCard, MagicBentoField } from '../motion/MagicBentoField';
import { useViewMotionLifecycle } from '../motion/bentoMotion';
import {
  LatencyComparisonViz,
  ModelLoadComparisonViz,
  type ComparisonMetricRow,
} from '../visuals/StudioCharts';
import { EChartsBudgetRadialChart } from '../evilcharts/blocks/budget-echarts-radial-chart';
import { EChartsMarketSharePieChart } from '../evilcharts/blocks/market-share-echarts-pie-chart';
import { ConfidenceRadialComparison } from '../evilcharts/ConfidenceRadialComparison';
import {
  buildComparisonConfidenceRadials,
  buildComparisonPolarityPie,
  buildComparisonTokenBudgets,
} from '../evilcharts/sentimentChartData';

interface ComparisonViewProps {
  runs: SessionRunRecord[];
  backendModels: readonly ModelInfo[];
  theme: ThemeMode;
  visualEffort: VisualEffort;
  reducedMotion: boolean;
  onBackToAnalysis: () => void;
  onOpenSidebar: () => void;
  onInspectRun: (run: SessionRunRecord) => void;
  onRemoveFromComparison: (id: string) => void;
}

export function ComparisonView({
  runs,
  backendModels,
  theme,
  visualEffort,
  reducedMotion,
  onBackToAnalysis,
  onOpenSidebar,
  onInspectRun,
  onRemoveFromComparison,
}: ComparisonViewProps) {
  const selectionKey = useMemo(() => runs.map((r) => r.id).join('|'), [runs]);
  const { animateCards, animateData, dataKey } = useViewMotionLifecycle(
    'compare',
    selectionKey || 'empty',
    reducedMotion,
  );

  const enriched = useMemo(
    () =>
      runs.map((run, idx) => ({
        run,
        indexLabel: String(idx + 1).padStart(2, '0'),
        meta: resolveModelMetadata(run.prediction, backendModels),
        confidencePct: run.prediction.confidence * 100,
        posPct: run.prediction.probabilities.positive * 100,
        negPct: run.prediction.probabilities.negative * 100,
        marginPct:
          Math.abs(
            run.prediction.probabilities.positive - run.prediction.probabilities.negative,
          ) * 100,
        isCached: run.prediction.model_load_time_ms === 0,
      })),
    [runs, backendModels],
  );

  const metricRows = useMemo<ComparisonMetricRow[]>(
    () =>
      enriched.map((item) => ({
        id: item.run.id,
        indexLabel: item.indexLabel,
        modelName: item.meta.displayName,
        label: item.run.prediction.label,
        confidencePct: item.confidencePct,
        inferenceMs: item.run.prediction.inference_time_ms,
        modelLoadMs: item.run.prediction.model_load_time_ms,
        device: item.run.prediction.device,
        tokenCount: item.run.prediction.token_count,
        maxLength: item.run.prediction.max_length,
        truncated: item.run.prediction.truncated,
      })),
    [enriched],
  );

  const confidenceRadial = useMemo(
    () => buildComparisonConfidenceRadials(runs, backendModels),
    [runs, backendModels],
  );
  const tokenBudgets = useMemo(
    () => buildComparisonTokenBudgets(runs, backendModels),
    [runs, backendModels],
  );
  const polarityPie = useMemo(() => buildComparisonPolarityPie(runs), [runs]);

  if (enriched.length < 2) {
    return (
      <section className="compare-stage" aria-label="Model comparison">
        <header className={`studio-masthead${animateCards ? ' studio-masthead--animate' : ''}`}>
          <div className="studio-masthead__left">
            <div className="studio-masthead__kicker">
              <span className="studio-live-dot" aria-hidden="true" />
              <span>Local session · 0 API calls</span>
            </div>
            <h1 className="studio-masthead__title">Model Comparison Studio</h1>
          </div>
          <button type="button" className="studio-btn" onClick={onBackToAnalysis}>
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Back to Analysis</span>
          </button>
        </header>

        <MagicBentoField
          theme={theme}
          visualEffort={visualEffort}
          reducedMotion={reducedMotion}
          animateIntro={animateCards}
          radius={22}
        >
          <MagicBentoCard order={0} borderSweep cardClassName="compare-empty-card">
            <div className="compare-empty-state">
              <h2>Select at least 2 saved runs to compare</h2>
              <p>
                Open the Session Sidebar and check 2 to {MAX_COMPARISON_RUNS} saved analyses to
                inspect verdicts, confidence spreads, inference latency, model load overhead, and
                per-model token utilization locally with zero backend requests.
              </p>
              <div className="results-toolbar__actions">
                <button
                  type="button"
                  className="studio-btn studio-btn--primary"
                  onClick={onOpenSidebar}
                >
                  <PanelLeft size={14} strokeWidth={1.9} aria-hidden="true" />
                  <span>Open Sidebar</span>
                </button>
                <button type="button" className="studio-btn" onClick={onBackToAnalysis}>
                  Back to Analysis
                </button>
              </div>
            </div>
          </MagicBentoCard>
        </MagicBentoField>
      </section>
    );
  }

  const { positiveCount, negativeCount, slices: polaritySlices } = polarityPie;
  const truncatedCount = enriched.filter((item) => item.run.prediction.truncated).length;

  const highestConf = enriched.reduce((best, cur) =>
    cur.confidencePct > best.confidencePct ? cur : best,
  );
  const fastestRun = enriched.reduce((best, cur) =>
    cur.run.prediction.inference_time_ms < best.run.prediction.inference_time_ms ? cur : best,
  );

  const uniqueTexts = new Set(enriched.map((item) => item.run.text.trim().replace(/\s+/g, ' ')));
  const hasDifferentTexts = uniqueTexts.size > 1;
  const consensusLabel =
    positiveCount === enriched.length
      ? 'Unanimous Positive'
      : negativeCount === enriched.length
        ? 'Unanimous Negative'
        : 'Divergent Polarity';

  const chartsStartOrder = 1 + enriched.length;
  const tableOrder = chartsStartOrder + 4;

  return (
    <section className="compare-stage" aria-label="Model comparison">
      {/* A. Editorial Comparison Header */}
      <header className={`studio-masthead${animateCards ? ' studio-masthead--animate' : ''}`}>
        <div className="studio-masthead__left">
          <div className="studio-masthead__kicker">
            <span className="studio-live-dot" aria-hidden="true" />
            <span>{enriched.length} saved runs</span>
            <span className="studio-sep" aria-hidden="true">/</span>
            <span>{consensusLabel}</span>
            <span className="studio-sep" aria-hidden="true">/</span>
            <span className="mono">Local session · 0 API calls</span>
          </div>
          <h1 className="studio-masthead__title">Model Comparison Studio</h1>
        </div>

        <div className="results-toolbar__actions">
          <button type="button" className="studio-btn" onClick={onOpenSidebar}>
            <PanelLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Edit Selection</span>
          </button>
          <button
            type="button"
            className="studio-btn studio-btn--primary"
            onClick={onBackToAnalysis}
          >
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Back to Analysis</span>
          </button>
        </div>
      </header>

      {hasDifferentTexts ? (
        <div className="compare-integrity-note" role="note">
          <Info size={14} strokeWidth={2} style={{ flex: 'none' }} aria-hidden="true" />
          <span>
            Selected runs evaluated different review texts. Confidence scores reflect per-review
            certainty rather than comparative model accuracy.
          </span>
        </div>
      ) : null}

      <MagicBentoField
        key={reducedMotion ? 'rm' : 'm'}
        theme={theme}
        visualEffort={visualEffort}
        reducedMotion={reducedMotion}
        animateIntro={animateCards}
        staggerMs={55}
        radius={22}
        className="compare-bento-stack"
      >
        {/* B. Editorial Summary Ribbon with EvilCharts Polarity Distribution Donut */}
        <MagicBentoCard order={0} borderSweep cardClassName="studio-summary-ribbon">
          <div key={dataKey} className="studio-summary-ribbon__grid">
            <div className="studio-summary-ribbon__col studio-summary-ribbon__col--wide">
              <span className="studio-kv-label">Polarity distribution</span>
              <EChartsMarketSharePieChart
                slices={polaritySlices}
                centerValue={String(enriched.length)}
                centerLabel="Runs"
                layout="compact"
                animate={animateData}
                animationKey={dataKey}
              />
            </div>

            <div className="studio-summary-ribbon__col">
              <span className="studio-kv-label">Highest confidence</span>
              <span className="studio-summary-ribbon__num mono">
                <AnimatedNumber
                  value={highestConf.confidencePct}
                  format={(n) => `${n.toFixed(2)}%`}
                  animate={animateData}
                  animationKey={dataKey}
                  durationMs={640}
                  delayMs={160}
                />
              </span>
              <span className="studio-summary-ribbon__sub">
                {highestConf.indexLabel} · {highestConf.meta.displayName}
              </span>
            </div>

            <div className="studio-summary-ribbon__col">
              <span className="studio-kv-label">Fastest inference</span>
              <span className="studio-summary-ribbon__num mono">
                <AnimatedNumber
                  value={fastestRun.run.prediction.inference_time_ms}
                  format={(n) => `${n.toFixed(2)} ms`}
                  animate={animateData}
                  animationKey={dataKey}
                  durationMs={640}
                  delayMs={210}
                />
              </span>
              <span className="studio-summary-ribbon__sub">
                {fastestRun.indexLabel} · {fastestRun.meta.displayName} (
                {fastestRun.run.prediction.device.toUpperCase()})
              </span>
            </div>

            <div className="studio-summary-ribbon__col">
              <span className="studio-kv-label">Truncated runs</span>
              <span
                className={`studio-summary-ribbon__num mono${
                  truncatedCount > 0 ? ' studio-warn-ink' : ''
                }`}
              >
                {truncatedCount} / {enriched.length}
              </span>
              <span className="studio-summary-ribbon__sub">
                {truncatedCount === 0 ? 'All within model cap' : 'Exceeded model max_length'}
              </span>
            </div>
          </div>
        </MagicBentoCard>

        {/* C. Model Identity Monoliths */}
        <section className="compare-section" aria-label="Selected model runs">
          <div className="compare-section__head">
            <h2 className="compare-section__title">Model identity &amp; verdicts</h2>
            <span className="studio-muted mono">
              {hasDifferentTexts ? 'Distinct review inputs' : 'Shared review input'}
            </span>
          </div>

          <div className="studio-identity-grid">
            {enriched.map((item, idx) => {
              const { run, meta } = item;
              const isPos = run.prediction.label === 'positive';
              return (
                <MagicBentoCard
                  key={run.id}
                  order={1 + idx}
                  as="article"
                  borderSweep
                  cardClassName="studio-identity-card"
                >
                  <div className="studio-identity-card__inner">
                    <div className="studio-identity__top">
                      <span className="studio-identity__idx mono">{item.indexLabel}</span>
                      <span className="studio-muted mono">{run.timestamp}</span>
                    </div>

                    <div className="studio-identity__header">
                      <h3 className="studio-identity__name">{meta.displayName}</h3>
                      <p className="studio-identity__meta">
                        {meta.owner ?? 'Unassigned contributor'}
                        {meta.architecture ? ` · ${meta.architecture}` : ''}
                      </p>
                      <span className="studio-identity__ckpt mono">
                        {meta.checkpoint ?? meta.id}
                      </span>
                    </div>

                    <div className="studio-identity__verdict-row">
                      <div
                        className={`studio-identity__verdict studio-identity__verdict--${
                          isPos ? 'positive' : 'negative'
                        }`}
                      >
                        {isPos ? (
                          <ThumbsUp size={15} strokeWidth={2.2} aria-hidden="true" />
                        ) : (
                          <ThumbsDown size={15} strokeWidth={2.2} aria-hidden="true" />
                        )}
                        <span>{isPos ? 'Positive' : 'Negative'}</span>
                      </div>

                      <div className="studio-identity__conf mono">
                        <AnimatedNumber
                          value={item.confidencePct}
                          format={(n) => `${n.toFixed(2)}%`}
                          animate={animateData}
                          animationKey={dataKey}
                          durationMs={640}
                          delayMs={200 + idx * 60}
                        />
                      </div>
                    </div>

                    {/* Semantic Green / Red mini proportional probability split */}
                    <div
                      key={`split-${dataKey}-${run.id}`}
                      className="studio-mini-split"
                      aria-hidden="true"
                    >
                      {item.posPct > 0 ? (
                        <span
                          className={`studio-mini-split__pos${
                            animateData ? ' studio-slab-bar--animate' : ''
                          }`}
                          style={
                            {
                              flex: `${item.posPct} 1 0%`,
                              '--bar-delay': `${240 + idx * 60}ms`,
                              '--bar-duration': '540ms',
                            } as CSSProperties
                          }
                        />
                      ) : null}
                      {item.negPct > 0 ? (
                        <span
                          className={`studio-mini-split__neg${
                            animateData ? ' studio-slab-bar--animate' : ''
                          }`}
                          style={
                            {
                              flex: `${item.negPct} 1 0%`,
                              '--bar-delay': `${280 + idx * 60}ms`,
                              '--bar-duration': '540ms',
                            } as CSSProperties
                          }
                        />
                      ) : null}
                    </div>

                    <p className="compare-run-card__excerpt" title={run.text}>
                      “{run.text}”
                    </p>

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
                        aria-label={`Remove Run ${item.indexLabel} from comparison`}
                      >
                        <X size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </MagicBentoCard>
              );
            })}
          </div>
        </section>

        {/* D. Asymmetric Visual Metric Comparisons (EvilCharts Radial + Budget + Speed Slabs) */}
        <section className="compare-section" aria-label="Visual metric comparisons">
          <div className="compare-section__head">
            <h2 className="compare-section__title">Visual comparisons</h2>
            <span className="studio-muted mono">Actual backend measurements</span>
          </div>

          <div className="studio-compare-grid">
            {/* Concentric Multi-Ring EvilCharts Radial Confidence Comparison */}
            <MagicBentoCard
              order={chartsStartOrder}
              className="studio-span-7"
              borderSweep
              cardClassName="compare-chart-surface"
            >
              <div className="compare-chart-card__head">
                <h3 className="studio-card-heading">Confidence comparison</h3>
                <span className="studio-muted mono">Shared 0–100% scale · Click ring</span>
              </div>
              <ConfidenceRadialComparison
                rows={confidenceRadial.rows}
                chartData={confidenceRadial.chartData}
                chartConfig={confidenceRadial.chartConfig}
                spreadPp={confidenceRadial.spreadPp}
                animationKey={dataKey}
              />
            </MagicBentoCard>

            {/* Inference Latency (Horizontal Speed Slabs) */}
            <MagicBentoCard
              order={chartsStartOrder + 1}
              className="studio-span-5"
              borderSweep
              cardClassName="compare-chart-surface"
            >
              <div className="compare-chart-card__head">
                <h3 className="studio-card-heading">Inference latency</h3>
                <span className="studio-muted mono">Lower = faster · ms</span>
              </div>
              <LatencyComparisonViz
                rows={metricRows}
                animate={animateData}
                animationKey={dataKey}
              />
            </MagicBentoCard>

            {/* Per-Model EvilCharts Budget Radial Gauges for Token Utilization */}
            <MagicBentoCard
              order={chartsStartOrder + 2}
              className="studio-span-7"
              borderSweep
              cardClassName="compare-chart-surface"
            >
              <div className="compare-chart-card__head">
                <h3 className="studio-card-heading">Token budget utilization</h3>
                <span className="studio-muted mono">Per-model max_length</span>
              </div>
              <EChartsBudgetRadialChart
                items={tokenBudgets}
                gaugeSize={84}
                barSize={8}
                animationKey={dataKey}
              />
            </MagicBentoCard>

            {/* Model Load Overhead (Strictly Independent from Inference) */}
            <MagicBentoCard
              order={chartsStartOrder + 3}
              className="studio-span-5"
              borderSweep
              cardClassName="compare-chart-surface"
            >
              <div className="compare-chart-card__head">
                <h3 className="studio-card-heading">Model load overhead</h3>
                <span className="studio-muted mono">Separate from inference</span>
              </div>
              <ModelLoadComparisonViz
                rows={metricRows}
                animate={animateData}
                animationKey={dataKey}
              />
            </MagicBentoCard>
          </div>
        </section>

        {/* E. Technical Specification Ledger */}
        <section className="compare-section" aria-label="Detailed technical comparison">
          <div className="compare-section__head">
            <h2 className="compare-section__title">Technical specification ledger</h2>
            <span className="studio-muted mono">Unmodified backend values</span>
          </div>

          <MagicBentoCard order={tableOrder} borderSweep cardClassName="compare-table-card">
            <div className="table-scroll">
              <table className="data-table compare-detail-table">
                <thead>
                  <tr>
                    <th scope="col">Run &amp; Model</th>
                    <th scope="col">Contributor / Arch</th>
                    <th scope="col">Verdict</th>
                    <th scope="col" className="num-col">Confidence</th>
                    <th scope="col" className="num-col">P+ / P−</th>
                    <th scope="col" className="num-col">Margin</th>
                    <th scope="col" className="num-col">Inference</th>
                    <th scope="col" className="num-col">Model Load</th>
                    <th scope="col">Device</th>
                    <th scope="col" className="num-col">Tokens</th>
                  </tr>
                </thead>
                <tbody key={dataKey}>
                  {enriched.map((item, idx) => {
                    const { run, meta } = item;
                    const isPos = run.prediction.label === 'positive';
                    return (
                      <tr
                        key={run.id}
                        className={animateData ? 'compare-table-row--animate' : undefined}
                        style={
                          animateData
                            ? ({ '--row-delay': `${240 + idx * 45}ms` } as CSSProperties)
                            : undefined
                        }
                      >
                        <td>
                          <div className="compare-table-model">
                            <span className="compare-table-model__title">
                              {item.indexLabel} · {meta.displayName}
                            </span>
                            <span className="compare-table-model__sub mono">
                              {meta.checkpoint ?? meta.id}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="compare-table-model">
                            <span>{meta.owner ?? '—'}</span>
                            <span className="compare-table-model__sub">
                              {meta.architecture ?? '—'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`studio-table-verdict studio-table-verdict--${
                              isPos ? 'positive' : 'negative'
                            }`}
                          >
                            {isPos ? 'Positive' : 'Negative'}
                          </span>
                        </td>
                        <td className="num-col mono">{item.confidencePct.toFixed(2)}%</td>
                        <td className="num-col mono">
                          {item.posPct.toFixed(1)}% / {item.negPct.toFixed(1)}%
                        </td>
                        <td className="num-col mono compare-table-accent">
                          {item.marginPct.toFixed(2)} pp
                        </td>
                        <td className="num-col mono">
                          {run.prediction.inference_time_ms.toFixed(2)} ms
                        </td>
                        <td className="num-col mono">
                          {item.isCached
                            ? 'Cached · 0.0 ms'
                            : `${run.prediction.model_load_time_ms.toFixed(1)} ms`}
                        </td>
                        <td className="mono">{run.prediction.device.toUpperCase()}</td>
                        <td className="num-col mono">
                          {run.prediction.token_count} / {run.prediction.max_length}
                          {run.prediction.truncated ? (
                            <span className="compare-table-trunc"> (trunc)</span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </MagicBentoCard>
        </section>
      </MagicBentoField>
    </section>
  );
}
