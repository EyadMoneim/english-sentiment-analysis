import { useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Flame,
  PencilLine,
  Plus,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { ModelInfo, SessionRunRecord, VisualEffort } from '../types/sentiment';
import { resolveModelMetadata } from '../utils/modelMetadata';
import { AnimatedNumber } from '../components/motion/AnimatedNumber';
import { MagicBentoCard, MagicBentoField } from '../components/motion/MagicBentoField';
import {
  ProbabilityMonolith,
  TelemetryPulseScale,
  TokenBlockMatrix,
} from './components/PrototypeBlocks';

interface AnalysisResultsPrototypeProps {
  run: SessionRunRecord;
  backendModels: readonly ModelInfo[];
  theme: ThemeMode;
  visualEffort: VisualEffort;
  reducedMotion: boolean;
  replayNonce: number;
  onSwitchToComparison: () => void;
}

function getCertaintyLabel(confidence: number): string {
  if (confidence >= 0.9) return 'Very high certainty';
  if (confidence >= 0.75) return 'High certainty';
  if (confidence >= 0.6) return 'Moderate certainty';
  return 'Borderline confidence';
}

export function AnalysisResultsPrototype({
  run,
  backendModels,
  theme,
  visualEffort,
  reducedMotion,
  replayNonce,
  onSwitchToComparison,
}: AnalysisResultsPrototypeProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [inCompare, setInCompare] = useState(true);

  const animate = !reducedMotion;
  const { prediction } = run;
  const isPositive = prediction.label === 'positive';
  const verdictLabel = isPositive ? 'Positive' : 'Negative';
  const confidencePct = prediction.confidence * 100;
  const isCached = prediction.model_load_time_ms === 0;
  const safeMax = Math.max(1, prediction.max_length);
  const tokenRatioPct = Math.min(100, (prediction.token_count / safeMax) * 100);
  const words = run.text.trim() ? run.text.trim().split(/\s+/).length : 0;
  const needsExpand = run.text.length > 260;
  const meta = resolveModelMetadata(prediction, backendModels);

  const sweepStyle = (index: number): CSSProperties | undefined =>
    animate ? ({ '--sweep-delay': `${120 + index * 65}ms` } as CSSProperties) : undefined;

  async function handleCopy() {
    const text = `Verdict: ${verdictLabel} (${confidencePct.toFixed(2)}%) · Model: ${meta.displayName} · Latency: ${prediction.inference_time_ms.toFixed(2)} ms`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore in restricted clipboard environments
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <section className="proto-page" aria-label="Analysis Results visual prototype">
      {/* Editorial Top Bar */}
      <header className={`proto-masthead${animate ? ' proto-masthead--animate' : ''}`}>
        <div className="proto-masthead__left">
          <div className="proto-masthead__kicker">
            <span className="proto-live-dot" aria-hidden="true" />
            <span>{meta.displayName}</span>
            <span className="proto-sep" aria-hidden="true">/</span>
            <span className="mono">{prediction.device.toUpperCase()}</span>
            <span className="proto-sep" aria-hidden="true">/</span>
            <span className="mono">{run.timestamp}</span>
          </div>
          <h1 className="proto-masthead__title">Sentiment Analysis Report</h1>
        </div>

        <div className="proto-masthead__actions">
          <button type="button" className="studio-btn" onClick={onSwitchToComparison}>
            <BarChart3 size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Compare Runs (3)</span>
          </button>
          <button type="button" className="studio-btn studio-btn--primary">
            <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>New Analysis</span>
          </button>
        </div>
      </header>

      {/* Asymmetric 12-Column Interactive Bento Lab */}
      <MagicBentoField
        key={`results-${run.id}-${replayNonce}-${reducedMotion ? 'rm' : 'm'}`}
        theme={theme}
        visualEffort={visualEffort}
        reducedMotion={reducedMotion}
        animateIntro={animate}
        staggerMs={60}
        radius={22}
        className="proto-bento-grid proto-bento-grid--results"
      >
        {/* 1. VERDICT MONOLITH — 7 cols */}
        <MagicBentoCard
          order={0}
          className="proto-span-7"
          cardClassName={`proto-card proto-card--verdict proto-card--${isPositive ? 'positive' : 'negative'}${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(0)} aria-hidden="true" />
          <div className="proto-card__inner proto-verdict">
            <div className="proto-card__head">
              <span className="proto-card__heading">Sentiment verdict</span>
              <span className="proto-verdict__class mono">
                Class {prediction.label_id} · {getCertaintyLabel(prediction.confidence)}
              </span>
            </div>

            <div className="proto-verdict__body">
              <div className={`proto-verdict__identity${animate ? ' proto-verdict__identity--animate' : ''}`}>
                <span
                  className={`proto-verdict__mark proto-verdict__mark--${isPositive ? 'positive' : 'negative'}`}
                  aria-hidden="true"
                >
                  {isPositive ? (
                    <ThumbsUp size={26} strokeWidth={2} />
                  ) : (
                    <ThumbsDown size={26} strokeWidth={2} />
                  )}
                </span>
                <div>
                  <h2
                    className={`proto-verdict__word proto-verdict__word--${isPositive ? 'positive' : 'negative'}`}
                  >
                    {verdictLabel}
                  </h2>
                  <p className="proto-verdict__sub">
                    Local softmax classification on {meta.displayName}
                  </p>
                </div>
              </div>

              <div className="proto-verdict__score">
                <div className="proto-verdict__figure mono">
                  <AnimatedNumber
                    value={confidencePct}
                    format={(n) => n.toFixed(2)}
                    animate={animate}
                    durationMs={720}
                    delayMs={150}
                  />
                  <span className="proto-verdict__pct">%</span>
                </div>
                <span className="proto-verdict__caption">Confidence</span>
              </div>
            </div>

            {/* Subtle confidence horizon strip */}
            <div className="proto-verdict__horizon" aria-hidden="true">
              <div
                className={`proto-verdict__horizon-fill proto-verdict__horizon-fill--${isPositive ? 'positive' : 'negative'}${
                  animate ? ' proto-slab-bar--animate' : ''
                }`}
                style={
                  {
                    width: `${confidencePct}%`,
                    '--bar-delay': '220ms',
                    '--bar-duration': '680ms',
                  } as CSSProperties
                }
              />
            </div>

            <div className="proto-card__foot">
              <span className="proto-foot-note mono">
                P(+) {(prediction.probabilities.positive * 100).toFixed(2)}% · P(−){' '}
                {(prediction.probabilities.negative * 100).toFixed(2)}%
              </span>
              <button
                type="button"
                className="studio-btn studio-btn--subtle"
                onClick={() => void handleCopy()}
              >
                {copied ? (
                  <>
                    <Check size={13} strokeWidth={2.2} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} strokeWidth={1.9} aria-hidden="true" />
                    <span>Copy summary</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </MagicBentoCard>

        {/* 2. INFERENCE TELEMETRY CHAMBER — 5 cols */}
        <MagicBentoCard
          order={1}
          className="proto-span-5"
          cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(1)} aria-hidden="true" />
          <div className="proto-card__inner proto-telemetry">
            <div className="proto-card__head">
              <span className="proto-card__heading">Inference telemetry</span>
              <span className="proto-device-inline mono">
                <Cpu size={12} strokeWidth={1.9} aria-hidden="true" />
                <span>{prediction.device.toUpperCase()}</span>
              </span>
            </div>

            <div className="proto-telemetry__hero">
              <div>
                <div className="proto-big-num mono">
                  <AnimatedNumber
                    value={prediction.inference_time_ms}
                    format={(n) => n.toFixed(2)}
                    animate={animate}
                    durationMs={660}
                    delayMs={180}
                  />
                  <span className="proto-big-num__unit">ms</span>
                </div>
                <span className="proto-sub-caption">Forward-pass execution time</span>
              </div>

              <TelemetryPulseScale
                inferenceMs={prediction.inference_time_ms}
                animate={animate}
              />
            </div>

            {/* Distinct Model Load compartment — strictly separated from inference */}
            <div className="proto-telemetry__split">
              <div className="proto-telemetry__cell">
                <span className="proto-kv-label">Model load time</span>
                <span className="proto-kv-val mono">
                  {isCached ? (
                    <span className="proto-state-tag proto-state-tag--warm">
                      <Zap size={11} strokeWidth={2.2} aria-hidden="true" />
                      <span>0.0 ms</span>
                    </span>
                  ) : (
                    <span className="proto-state-tag proto-state-tag--cold">
                      <Flame size={11} strokeWidth={2.2} aria-hidden="true" />
                      <AnimatedNumber
                        value={prediction.model_load_time_ms}
                        format={(n) => `${n.toFixed(1)} ms`}
                        animate={animate}
                        durationMs={640}
                        delayMs={260}
                      />
                    </span>
                  )}
                </span>
              </div>

              <div className="proto-telemetry__cell">
                <span className="proto-kv-label">Execution state</span>
                <span className="proto-kv-val">
                  {isCached ? 'Warm resident cache' : 'Cold weight load'}
                </span>
              </div>
            </div>
          </div>
        </MagicBentoCard>

        {/* 3. PROBABILITY DISTRIBUTION MONOLITH — 8 cols */}
        <MagicBentoCard
          order={2}
          className="proto-span-8"
          cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(2)} aria-hidden="true" />
          <div className="proto-card__inner">
            <div className="proto-card__head">
              <span className="proto-card__heading">Probability distribution</span>
              <span className="proto-muted mono">Softmax split · 0–100%</span>
            </div>

            <ProbabilityMonolith
              positive={prediction.probabilities.positive}
              negative={prediction.probabilities.negative}
              animate={animate}
            />
          </div>
        </MagicBentoCard>

        {/* 4. TOKEN WINDOW MATRIX — 4 cols */}
        <MagicBentoCard
          order={3}
          className="proto-span-4"
          cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(3)} aria-hidden="true" />
          <div className="proto-card__inner proto-tokens">
            <div className="proto-card__head">
              <span className="proto-card__heading">Token window</span>
              <span
                className={`mono proto-token-status${
                  prediction.truncated ? ' proto-token-status--warn' : ''
                }`}
              >
                {prediction.truncated ? 'Truncated' : `${tokenRatioPct.toFixed(0)}% used`}
              </span>
            </div>

            <div className="proto-tokens__num-row">
              <div className="proto-med-num mono">
                <AnimatedNumber
                  value={prediction.token_count}
                  format={(n) => String(Math.round(n))}
                  animate={animate}
                  durationMs={620}
                  delayMs={220}
                />
                <span className="proto-med-num__cap"> / {prediction.max_length}</span>
              </div>
              <span className="proto-muted mono">{words} words</span>
            </div>

            <TokenBlockMatrix
              tokenCount={prediction.token_count}
              maxLength={prediction.max_length}
              truncated={prediction.truncated}
              animate={animate}
            />

            {prediction.truncated ? (
              <div className="proto-warn-note" role="note">
                <AlertTriangle size={13} strokeWidth={2} style={{ flex: 'none' }} aria-hidden="true" />
                <span>Input exceeded {prediction.max_length}-token window and was truncated.</span>
              </div>
            ) : (
              <div className="proto-card__foot proto-card__foot--tight">
                <span className="proto-foot-note mono">
                  {run.text.length.toLocaleString()} chars · Full text encoded
                </span>
              </div>
            )}
          </div>
        </MagicBentoCard>

        {/* 5. MODEL PROVENANCE — 5 cols */}
        <MagicBentoCard
          order={4}
          className="proto-span-5"
          cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(4)} aria-hidden="true" />
          <div className="proto-card__inner proto-provenance">
            <div className="proto-card__head">
              <span className="proto-card__heading">Model provenance</span>
              <span className="proto-muted mono">Offline local</span>
            </div>

            <div className="proto-provenance__title-block">
              <h3 className="proto-provenance__name">{meta.displayName}</h3>
              <p className="proto-provenance__sub">
                {meta.owner ?? 'Unassigned contributor'}
                {meta.architecture ? ` · ${meta.architecture}` : ''}
              </p>
            </div>

            <dl className="proto-spec-grid">
              <div>
                <dt>Checkpoint</dt>
                <dd className="mono" title={meta.checkpoint ?? undefined}>
                  {meta.checkpoint ?? meta.id}
                </dd>
              </div>
              <div>
                <dt>Token limit</dt>
                <dd className="mono">{prediction.max_length} tokens</dd>
              </div>
              <div>
                <dt>Verified IMDB F1</dt>
                <dd className={`mono${meta.verifiedEval ? ' proto-accent-ink' : ''}`}>
                  {meta.verifiedEval ? `${(meta.verifiedEval.f1 * 100).toFixed(2)}%` : 'Not benchmarked'}
                </dd>
              </div>
              <div>
                <dt>Verified accuracy</dt>
                <dd className="mono">
                  {meta.verifiedEval ? `${(meta.verifiedEval.accuracy * 100).toFixed(2)}%` : '—'}
                </dd>
              </div>
            </dl>

            <div className="proto-card__foot">
              <span className="proto-foot-note mono">{meta.id}</span>
              <button type="button" className="studio-btn studio-btn--subtle">
                <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
                <span>View Specs</span>
              </button>
            </div>
          </div>
        </MagicBentoCard>

        {/* 6. ANALYZED REVIEW EXCERPT — 7 cols */}
        <MagicBentoCard
          order={5}
          className="proto-span-7"
          cardClassName={`proto-card${animate ? ' proto-card--sweep' : ''}`}
        >
          <span className="proto-border-sweep" style={sweepStyle(5)} aria-hidden="true" />
          <div className="proto-card__inner proto-excerpt">
            <div className="proto-card__head">
              <span className="proto-card__heading">Analyzed review</span>
              <span className="proto-muted mono">
                {words} words · {run.text.length} chars
              </span>
            </div>

            <blockquote className={`proto-editorial-quote${animate ? ' proto-editorial-quote--animate' : ''}`}>
              <p className={!expanded && needsExpand ? 'proto-editorial-quote__clamped' : undefined}>
                “{run.text}”
              </p>
            </blockquote>

            {needsExpand ? (
              <button
                type="button"
                className="excerpt-toggle"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
              >
                {expanded ? 'Show less' : 'Read full review'}
              </button>
            ) : null}

            <div className="proto-card__foot">
              <div className="proto-excerpt__actions">
                <button type="button" className="studio-btn studio-btn--subtle">
                  <PencilLine size={13} strokeWidth={1.9} aria-hidden="true" />
                  <span>Edit &amp; Re-run</span>
                </button>
                <button
                  type="button"
                  className={`studio-btn studio-btn--subtle${inCompare ? ' studio-btn--primary' : ''}`}
                  onClick={() => setInCompare((prev) => !prev)}
                >
                  <BarChart3 size={13} strokeWidth={1.9} aria-hidden="true" />
                  <span>{inCompare ? 'In Comparison' : 'Add to Compare'}</span>
                </button>
                <button type="button" className="studio-btn studio-btn--subtle">
                  <Plus size={13} strokeWidth={2} aria-hidden="true" />
                  <span>New Analysis</span>
                </button>
              </div>
            </div>
          </div>
        </MagicBentoCard>
      </MagicBentoField>
    </section>
  );
}
