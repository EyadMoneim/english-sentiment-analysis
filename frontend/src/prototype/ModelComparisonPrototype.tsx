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
import type { ThemeMode } from '../hooks/useTheme';
import type { ModelInfo, SessionRunRecord, VisualEffort } from '../types/sentiment';
import { resolveModelMetadata } from '../utils/modelMetadata';
import { AnimatedNumber } from '../components/motion/AnimatedNumber';
import { MagicBentoCard, MagicBentoField } from '../components/motion/MagicBentoField';
import {
  ConfidenceComparisonViz,
  LatencyComparisonViz,
  ModelLoadComparisonViz,
  TokenComparisonViz,
  type ComparisonMetricRow,
} from './components/PrototypeBlocks';

interface ModelComparisonPrototypeProps {
  runs: readonly SessionRunRecord[];
  backendModels: readonly ModelInfo[];
  theme: ThemeMode;
  visualEffort: VisualEffort;
  reducedMotion: boolean;
  replayNonce: number;
  onSwitchToResults: () => void;
}

export function ModelComparisonPrototype({
  runs,
  backendModels,
  theme,
  visualEffort,
  reducedMotion,
  replayNonce,
  onSwitchToResults,
}: ModelComparisonPrototypeProps) {
  const animate = !reducedMotion;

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

  const positiveCount = enriched.filter((item) => item.run.prediction.label === 'positive').length;
  const negativeCount = enriched.length - positiveCount;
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

  const sweepStyle = (index: number): CSSProperties | undefined =>
    animate ? ({ '--sweep-delay': `${110 + index * 60}ms` } as CSSProperties) : undefined;

  return (
    <section className="proto-page" aria-label="Model Comparison visual prototype">
      {/* Editorial Comparison Header */}
      <header className={`proto-masthead${animate ? ' proto-masthead--animate' : ''}`}>
        <div className="proto-masthead__left">
          <div className="proto-masthead__kicker">
            <span className="proto-live-dot" aria-hidden="true" />
            <span>{enriched.length} saved runs</span>
            <span className="proto-sep" aria-hidden="true">/</span>
            <span>{consensusLabel}</span>
            <span className="proto-sep" aria-hidden="true">/</span>
            <span className="mono">Local session · 0 API calls</span>
          </div>
          <h1 className="proto-masthead__title">Model Comparison Studio</h1>
        </div>

        <div className="proto-masthead__actions">
          <button type="button" className="studio-btn">
            <PanelLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Edit Selection</span>
          </button>
          <button
            type="button"
            className="studio-btn studio-btn--primary"
            onClick={onSwitchToResults}
          >
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Back to Analysis</span>
          </button>
        </div>
      </header>

      {hasDifferentTexts ? (
        <div className="proto-integrity-strip" role="note">
          <Info size={14} strokeWidth={2} style={{ flex: 'none' }} aria-hidden="true" />
          <span>
            These runs evaluated different review texts. Confidence reflects per-review certainty,
            not comparative model accuracy.
          </span>
        </div>
      ) : null}

      <MagicBentoField
        key={`compare-${enriched.map((e) => e.run.id).join('|')}-${replayNonce}-${reducedMotion ? 'rm' : 'm'}`}
        theme={theme}
        visualEffort={visualEffort}
        reducedMotion={reducedMotion}
        animateIntro={animate}
        staggerMs={55}
        radius={22}
        className="proto-compare-stack"
      >
        {/* 1. EDITORIAL SUMMARY RIBBON (Single architectural slab — NOT 4 generic stat boxes) */}
        <MagicBentoCard
          order={0}
          cardClassName={`proto-card proto-summary-ribbon${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(0)} aria-hidden="true" />
          <div className="proto-summary-ribbon__grid">
            <div className="proto-summary-ribbon__col proto-summary-ribbon__col--wide">
              <span className="proto-kv-label">Polarity distribution</span>
              <div className="proto-polarity-block-bar" aria-label={`${positiveCount} positive, ${negativeCount} negative`}>
                {positiveCount > 0 ? (
                  <div
                    className={`proto-polarity-block-bar__seg proto-polarity-block-bar__seg--positive${
                      animate ? ' proto-slab-bar--animate' : ''
                    }`}
                    style={
                      {
                        flexGrow: positiveCount,
                        '--bar-delay': '180ms',
                        '--bar-duration': '580ms',
                      } as CSSProperties
                    }
                  >
                    <ThumbsUp size={12} strokeWidth={2.2} aria-hidden="true" />
                    <span className="mono">{positiveCount} Pos</span>
                  </div>
                ) : null}
                {negativeCount > 0 ? (
                  <div
                    className={`proto-polarity-block-bar__seg proto-polarity-block-bar__seg--negative${
                      animate ? ' proto-slab-bar--animate' : ''
                    }`}
                    style={
                      {
                        flexGrow: negativeCount,
                        '--bar-delay': '240ms',
                        '--bar-duration': '580ms',
                      } as CSSProperties
                    }
                  >
                    <ThumbsDown size={12} strokeWidth={2.2} aria-hidden="true" />
                    <span className="mono">{negativeCount} Neg</span>
                  </div>
                ) : null}
              </div>
              <span className="proto-summary-ribbon__sub">{consensusLabel}</span>
            </div>

            <div className="proto-summary-ribbon__col">
              <span className="proto-kv-label">Highest confidence</span>
              <span className="proto-summary-ribbon__num mono">
                <AnimatedNumber
                  value={highestConf.confidencePct}
                  format={(n) => `${n.toFixed(2)}%`}
                  animate={animate}
                  durationMs={660}
                  delayMs={180}
                />
              </span>
              <span className="proto-summary-ribbon__sub">
                {highestConf.indexLabel} · {highestConf.meta.displayName}
              </span>
            </div>

            <div className="proto-summary-ribbon__col">
              <span className="proto-kv-label">Fastest inference</span>
              <span className="proto-summary-ribbon__num mono">
                <AnimatedNumber
                  value={fastestRun.run.prediction.inference_time_ms}
                  format={(n) => `${n.toFixed(2)} ms`}
                  animate={animate}
                  durationMs={660}
                  delayMs={230}
                />
              </span>
              <span className="proto-summary-ribbon__sub">
                {fastestRun.indexLabel} · {fastestRun.meta.displayName} ({fastestRun.run.prediction.device.toUpperCase()})
              </span>
            </div>

            <div className="proto-summary-ribbon__col">
              <span className="proto-kv-label">Truncated runs</span>
              <span
                className={`proto-summary-ribbon__num mono${
                  truncatedCount > 0 ? ' proto-warn-ink' : ''
                }`}
              >
                {truncatedCount} / {enriched.length}
              </span>
              <span className="proto-summary-ribbon__sub">
                {truncatedCount === 0 ? 'All within model cap' : 'Hit model max_length'}
              </span>
            </div>
          </div>
        </MagicBentoCard>

        {/* 2. MODEL IDENTITY MONOLITHS */}
        <section className="proto-section" aria-label="Model identity cards">
          <div className="proto-section__head">
            <h2 className="proto-section__title">Model identity &amp; verdicts</h2>
            <span className="proto-muted mono">
              {hasDifferentTexts ? 'Distinct review inputs' : 'Shared review input'}
            </span>
          </div>

          <div className="proto-identity-grid">
            {enriched.map((item, idx) => {
              const isPos = item.run.prediction.label === 'positive';
              return (
                <MagicBentoCard
                  key={item.run.id}
                  order={1 + idx}
                  as="article"
                  cardClassName={`proto-card proto-identity${animate ? ' proto-card--sweep' : ''}`}
                >
                  <span
                    className="proto-border-sweep"
                    style={sweepStyle(1 + idx)}
                    aria-hidden="true"
                  />
                  <div className="proto-card__inner">
                    <div className="proto-identity__top">
                      <span className="proto-identity__idx mono">{item.indexLabel}</span>
                      <span className="proto-muted mono">{item.run.timestamp}</span>
                    </div>

                    <div className="proto-identity__header">
                      <h3 className="proto-identity__name">{item.meta.displayName}</h3>
                      <p className="proto-identity__meta">
                        {item.meta.owner ?? 'Unassigned contributor'}
                        {item.meta.architecture ? ` · ${item.meta.architecture}` : ''}
                      </p>
                      <span className="proto-identity__ckpt mono">
                        {item.meta.checkpoint ?? item.meta.id}
                      </span>
                    </div>

                    {/* Prominent Verdict + Confidence Block */}
                    <div className="proto-identity__verdict-row">
                      <div
                        className={`proto-identity__verdict proto-identity__verdict--${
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

                      <div className="proto-identity__conf mono">
                        <AnimatedNumber
                          value={item.confidencePct}
                          format={(n) => `${n.toFixed(2)}%`}
                          animate={animate}
                          durationMs={660}
                          delayMs={220 + idx * 65}
                        />
                      </div>
                    </div>

                    {/* Mini proportional probability split block inside identity card */}
                    <div className="proto-mini-split" aria-hidden="true">
                      <span
                        className={`proto-mini-split__pos${animate ? ' proto-slab-bar--animate' : ''}`}
                        style={
                          {
                            width: `${Math.max(4, item.posPct)}%`,
                            '--bar-delay': `${260 + idx * 65}ms`,
                            '--bar-duration': '560ms',
                          } as CSSProperties
                        }
                      />
                      <span
                        className={`proto-mini-split__neg${animate ? ' proto-slab-bar--animate' : ''}`}
                        style={
                          {
                            width: `${Math.max(4, item.negPct)}%`,
                            '--bar-delay': `${300 + idx * 65}ms`,
                            '--bar-duration': '560ms',
                          } as CSSProperties
                        }
                      />
                    </div>

                    <p className="proto-identity__excerpt" title={item.run.text}>
                      “{item.run.text}”
                    </p>

                    <div className="proto-card__foot">
                      <button
                        type="button"
                        className="studio-btn studio-btn--subtle"
                        onClick={onSwitchToResults}
                      >
                        <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Inspect</span>
                      </button>
                      <button type="button" className="studio-btn studio-btn--subtle">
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

        {/* 3. ASYMMETRIC VISUAL COMPARISON STUDIO (7+5 / 7+5) */}
        <section className="proto-section" aria-label="Visual metric comparisons">
          <div className="proto-section__head">
            <h2 className="proto-section__title">Visual comparisons</h2>
            <span className="proto-muted mono">Actual local measurements</span>
          </div>

          <div className="proto-bento-grid proto-bento-grid--compare">
            {/* Confidence Comparison — 7 cols */}
            <MagicBentoCard
              order={4}
              className="proto-span-7"
              cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
            >
              <span className="proto-border-sweep" style={sweepStyle(4)} aria-hidden="true" />
              <div className="proto-card__inner">
                <div className="proto-card__head">
                  <span className="proto-card__heading">Confidence comparison</span>
                  <span className="proto-muted mono">0–100% scale</span>
                </div>
                <ConfidenceComparisonViz rows={metricRows} animate={animate} />
              </div>
            </MagicBentoCard>

            {/* Inference Latency — 5 cols */}
            <MagicBentoCard
              order={5}
              className="proto-span-5"
              cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
            >
              <span className="proto-border-sweep" style={sweepStyle(5)} aria-hidden="true" />
              <div className="proto-card__inner">
                <div className="proto-card__head">
                  <span className="proto-card__heading">Inference latency</span>
                  <span className="proto-muted mono">Lower = faster · ms</span>
                </div>
                <LatencyComparisonViz rows={metricRows} animate={animate} />
              </div>
            </MagicBentoCard>

            {/* Token Utilization Matrix — 7 cols */}
            <MagicBentoCard
              order={6}
              className="proto-span-7"
              cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
            >
              <span className="proto-border-sweep" style={sweepStyle(6)} aria-hidden="true" />
              <div className="proto-card__inner">
                <div className="proto-card__head">
                  <span className="proto-card__heading">Token window utilization</span>
                  <span className="proto-muted mono">Per-model max_length</span>
                </div>
                <TokenComparisonViz rows={metricRows} animate={animate} />
              </div>
            </MagicBentoCard>

            {/* Model Load Time (Strictly Independent) — 5 cols */}
            <MagicBentoCard
              order={7}
              className="proto-span-5"
              cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
            >
              <span className="proto-border-sweep" style={sweepStyle(7)} aria-hidden="true" />
              <div className="proto-card__inner">
                <div className="proto-card__head">
                  <span className="proto-card__heading">Model load overhead</span>
                  <span className="proto-muted mono">Separate from inference</span>
                </div>
                <ModelLoadComparisonViz rows={metricRows} animate={animate} />
              </div>
            </MagicBentoCard>
          </div>
        </section>

        {/* 4. DETAILED TECHNICAL LEDGER */}
        <section className="proto-section" aria-label="Technical comparison table">
          <div className="proto-section__head">
            <h2 className="proto-section__title">Technical specification ledger</h2>
            <span className="proto-muted mono">Unmodified backend values</span>
          </div>

          <MagicBentoCard
            order={8}
            cardClassName={`proto-card proto-table-surface${animate ? ' proto-card--sweep' : ''}`}
          >
            <span className="proto-border-sweep" style={sweepStyle(8)} aria-hidden="true" />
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
                <tbody>
                  {enriched.map((item, idx) => {
                    const isPos = item.run.prediction.label === 'positive';
                    return (
                      <tr
                        key={item.run.id}
                        className={animate ? 'compare-table-row--animate' : undefined}
                        style={
                          animate
                            ? ({ '--row-delay': `${280 + idx * 50}ms` } as CSSProperties)
                            : undefined
                        }
                      >
                        <td>
                          <div className="compare-table-model">
                            <span className="compare-table-model__title">
                              {item.indexLabel} · {item.meta.displayName}
                            </span>
                            <span className="compare-table-model__sub mono">
                              {item.meta.checkpoint ?? item.meta.id}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="compare-table-model">
                            <span>{item.meta.owner ?? '—'}</span>
                            <span className="compare-table-model__sub">
                              {item.meta.architecture ?? '—'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`proto-table-verdict proto-table-verdict--${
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
                        <td className="num-col mono proto-accent-ink">
                          {item.marginPct.toFixed(2)} pp
                        </td>
                        <td className="num-col mono">
                          {item.run.prediction.inference_time_ms.toFixed(2)} ms
                        </td>
                        <td className="num-col mono">
                          {item.isCached
                            ? 'Cached · 0.0 ms'
                            : `${item.run.prediction.model_load_time_ms.toFixed(1)} ms`}
                        </td>
                        <td className="mono">{item.run.prediction.device.toUpperCase()}</td>
                        <td className="num-col mono">
                          {item.run.prediction.token_count} / {item.run.prediction.max_length}
                          {item.run.prediction.truncated ? (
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
