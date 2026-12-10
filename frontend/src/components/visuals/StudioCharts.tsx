import type { CSSProperties } from 'react';
import { AlertTriangle, Flame, Zap } from 'lucide-react';
import { AnimatedNumber } from '../motion/AnimatedNumber';

/* ============================================================================
   1. ProbabilityMonolith — Substantial Proportional Split Block + 20-Cell Strata
   Semantic Green (Positive) & Red (Negative) chambers with restrained Purple
   accent for the delayed class separation margin callout.
   ============================================================================ */

interface ProbabilityMonolithProps {
  positive: number; // 0..1 from real PredictResponse
  negative: number; // 0..1 from real PredictResponse
  animate: boolean;
  animationKey?: string | number;
}

const STRATA_COUNT = 20;

export function ProbabilityMonolith({
  positive,
  negative,
  animate,
  animationKey,
}: ProbabilityMonolithProps) {
  const safePos = Number.isFinite(positive) ? Math.max(0, Math.min(1, positive)) : 0;
  const safeNeg = Number.isFinite(negative) ? Math.max(0, Math.min(1, negative)) : 0;
  const total = safePos + safeNeg;
  const posPct = total > 0 ? (safePos / total) * 100 : safePos * 100;
  const negPct = total > 0 ? (safeNeg / total) * 100 : safeNeg * 100;
  const displayPosPct = safePos * 100;
  const displayNegPct = safeNeg * 100;
  const marginPct = Math.abs(displayPosPct - displayNegPct);
  const posDominant = displayPosPct >= displayNegPct;

  const posSegments = Math.round((posPct / 100) * STRATA_COUNT);

  return (
    <div
      key={animationKey}
      className="studio-prob-monolith"
      role="group"
      aria-label={`Positive ${displayPosPct.toFixed(2)} percent, Negative ${displayNegPct.toFixed(2)} percent, class separation margin ${marginPct.toFixed(2)} percentage points`}
    >
      {/* Top numeric legend */}
      <div className="studio-prob-legend">
        <div className="studio-prob-legend__side">
          <span className="studio-prob-legend__title">
            <span className="studio-polarity-bar studio-polarity-bar--positive" aria-hidden="true" />
            <span>Positive</span>
            <span className="studio-muted mono">class 1</span>
          </span>
          <span
            className={`studio-prob-legend__num mono${
              posDominant ? ' studio-prob-legend__num--positive' : ''
            }`}
          >
            <AnimatedNumber
              value={displayPosPct}
              format={(n) => `${n.toFixed(2)}%`}
              animate={animate}
              animationKey={animationKey}
              durationMs={680}
              delayMs={160}
            />
          </span>
        </div>

        <div className="studio-prob-legend__side studio-prob-legend__side--right">
          <span className="studio-prob-legend__title">
            <span className="studio-muted mono">class 0</span>
            <span>Negative</span>
            <span className="studio-polarity-bar studio-polarity-bar--negative" aria-hidden="true" />
          </span>
          <span
            className={`studio-prob-legend__num mono${
              !posDominant ? ' studio-prob-legend__num--negative' : ''
            }`}
          >
            <AnimatedNumber
              value={displayNegPct}
              format={(n) => `${n.toFixed(2)}%`}
              animate={animate}
              animationKey={animationKey}
              durationMs={680}
              delayMs={220}
            />
          </span>
        </div>
      </div>

      {/* Main 86px-tall mathematically proportional split chambers (flex sums to exact 100%) */}
      <div className="studio-split-chamber">
        {posPct > 0 ? (
          <div
            className={`studio-split-chamber__block studio-split-chamber__block--pos ${
              posDominant
                ? 'studio-split-chamber__block--pos-dominant'
                : 'studio-split-chamber__block--pos-minor'
            }${animate ? ' studio-split-chamber__block--animate' : ''}`}
            style={
              {
                flex: `${posPct} 1 0%`,
                '--block-delay': '160ms',
                '--block-duration': '640ms',
              } as CSSProperties
            }
          >
            <span
              className="studio-split-chamber__edge studio-split-chamber__edge--positive"
              aria-hidden="true"
            />
            {posPct >= 18 ? (
              <div className="studio-split-chamber__inner">
                <span className="studio-split-chamber__label">Positive</span>
                <span className="studio-split-chamber__value mono">
                  <AnimatedNumber
                    value={displayPosPct}
                    format={(n) => `${n.toFixed(2)}%`}
                    animate={animate}
                    animationKey={animationKey}
                    durationMs={660}
                    delayMs={180}
                  />
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {negPct > 0 ? (
          <div
            className={`studio-split-chamber__block studio-split-chamber__block--neg ${
              !posDominant
                ? 'studio-split-chamber__block--neg-dominant'
                : 'studio-split-chamber__block--neg-minor'
            }${animate ? ' studio-split-chamber__block--animate-right' : ''}`}
            style={
              {
                flex: `${negPct} 1 0%`,
                '--block-delay': '240ms',
                '--block-duration': '640ms',
              } as CSSProperties
            }
          >
            {negPct >= 18 ? (
              <div className="studio-split-chamber__inner studio-split-chamber__inner--right">
                <span className="studio-split-chamber__label">Negative</span>
                <span className="studio-split-chamber__value mono">
                  <AnimatedNumber
                    value={displayNegPct}
                    format={(n) => `${n.toFixed(2)}%`}
                    animate={animate}
                    animationKey={animationKey}
                    durationMs={660}
                    delayMs={240}
                  />
                </span>
              </div>
            ) : null}
            <span
              className="studio-split-chamber__edge studio-split-chamber__edge--negative"
              aria-hidden="true"
            />
          </div>
        ) : null}
      </div>

      {/* 20-segment proportional semantic strata band */}
      <div className="studio-strata-row" aria-hidden="true">
        {Array.from({ length: STRATA_COUNT }, (_, idx) => {
          const isPositiveCell = idx < posSegments;
          const isDominantCell = posDominant ? isPositiveCell : !isPositiveCell;
          const toneClass = isPositiveCell
            ? isDominantCell
              ? 'studio-strata-cell--pos-dominant'
              : 'studio-strata-cell--pos-minor'
            : isDominantCell
              ? 'studio-strata-cell--neg-dominant'
              : 'studio-strata-cell--neg-minor';
          return (
            <span
              key={idx}
              className={`studio-strata-cell ${toneClass}${
                animate ? ' studio-strata-cell--animate' : ''
              }`}
              style={{ '--cell-delay': `${220 + idx * 18}ms` } as CSSProperties}
            />
          );
        })}
      </div>

      {/* Reference scale ticks */}
      <div className="studio-axis-ruler mono" aria-hidden="true">
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>100%</span>
      </div>

      {/* Delayed Class Separation Margin Callout (purple accent, reveals after split settles) */}
      <div
        className={`studio-margin-dimension${animate ? ' studio-margin-dimension--delayed' : ''}`}
      >
        <div className="studio-margin-dimension__copy">
          <span className="studio-margin-dimension__title">Class separation margin</span>
          <span className="studio-margin-dimension__formula mono">|P+ − P−|</span>
        </div>
        <div className="studio-margin-dimension__line" aria-hidden="true" />
        <span className="studio-margin-dimension__val mono">
          <AnimatedNumber
            value={marginPct}
            format={(n) => `${n.toFixed(2)} pp`}
            animate={animate}
            animationKey={animationKey}
            durationMs={520}
            delayMs={720}
          />
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
   2. TokenBlockMatrix — 32-Cell Progressive Rectangular Token Matrix
   Honors each model's exact `max_length` (never assumes 128).
   ============================================================================ */

interface TokenBlockMatrixProps {
  tokenCount: number;
  maxLength: number;
  truncated: boolean;
  animate: boolean;
  animationKey?: string | number;
  cells?: number;
}

export function TokenBlockMatrix({
  tokenCount,
  maxLength,
  truncated,
  animate,
  animationKey,
  cells = 32,
}: TokenBlockMatrixProps) {
  const safeMax = Math.max(1, maxLength);
  const ratio = Math.max(0, Math.min(1, tokenCount / safeMax));
  const exactActive = ratio * cells;
  const fullCells = Math.floor(exactActive);
  const partialFrac = exactActive - fullCells;
  const tokensPerBlock = safeMax / cells;

  return (
    <div key={animationKey} className="studio-token-matrix-wrap">
      <div
        className="studio-token-matrix"
        role="progressbar"
        aria-label="Token window utilization"
        aria-valuenow={tokenCount}
        aria-valuemin={0}
        aria-valuemax={maxLength}
        aria-valuetext={`${tokenCount} of ${maxLength} tokens (${Math.round(ratio * 100)}%)${
          truncated ? ', truncated' : ''
        }`}
      >
        {Array.from({ length: cells }, (_, idx) => {
          const isFull = idx < fullCells;
          const isPartial = idx === fullCells && partialFrac > 0.04;
          const isCutoffEdge = truncated && idx >= cells - 2;
          const isLit = isFull || isPartial;
          return (
            <span
              key={idx}
              className={`studio-token-cell${isLit ? ' studio-token-cell--lit' : ''}${
                isCutoffEdge ? ' studio-token-cell--warn' : ''
              }${animate && isLit ? ' studio-token-cell--animate' : ''}`}
              style={
                {
                  '--cell-delay': `${180 + idx * 18}ms`,
                  '--cell-fill': isFull
                    ? '100%'
                    : isPartial
                      ? `${Math.round(partialFrac * 100)}%`
                      : '0%',
                } as CSSProperties
              }
            >
              {isLit ? <span className="studio-token-cell__fill" /> : null}
            </span>
          );
        })}
      </div>

      <div className="studio-token-matrix__caption mono">
        <span>
          1 block ≈ {tokensPerBlock % 1 === 0 ? tokensPerBlock : tokensPerBlock.toFixed(1)} tok
        </span>
        <span>Cap {maxLength} tok</span>
      </div>
    </div>
  );
}

/* ============================================================================
   3. TokenStripMatrix — 24-Cell Horizontal Illuminating Block Strip (Comparison)
   ============================================================================ */

interface TokenStripMatrixProps {
  tokenCount: number;
  maxLength: number;
  truncated: boolean;
  animate: boolean;
  animationKey?: string | number;
  baseDelayMs?: number;
}

const STRIP_CELLS = 24;

export function TokenStripMatrix({
  tokenCount,
  maxLength,
  truncated,
  animate,
  animationKey,
  baseDelayMs = 240,
}: TokenStripMatrixProps) {
  const safeMax = Math.max(1, maxLength);
  const ratio = Math.max(0, Math.min(1, tokenCount / safeMax));
  const activeCount = Math.max(tokenCount > 0 ? 1 : 0, Math.round(ratio * STRIP_CELLS));

  return (
    <div
      key={animationKey}
      className="studio-token-strip"
      role="progressbar"
      aria-label="Run token utilization"
      aria-valuenow={tokenCount}
      aria-valuemin={0}
      aria-valuemax={maxLength}
      aria-valuetext={`${tokenCount} of ${maxLength} tokens (${Math.round(ratio * 100)}%)`}
    >
      {Array.from({ length: STRIP_CELLS }, (_, idx) => {
        const isLit = idx < activeCount;
        const isWarn = truncated && idx >= STRIP_CELLS - 3;
        return (
          <span
            key={idx}
            className={`studio-token-strip__cell${isLit ? ' studio-token-strip__cell--lit' : ''}${
              isWarn ? ' studio-token-strip__cell--warn' : ''
            }${animate && isLit ? ' studio-token-strip__cell--animate' : ''}`}
            style={{ '--cell-delay': `${baseDelayMs + idx * 16}ms` } as CSSProperties}
          />
        );
      })}
    </div>
  );
}

/* ============================================================================
   4. TelemetryPulseScale — Logarithmic Millisecond Scale for Inference Telemetry
   ============================================================================ */

interface TelemetryPulseScaleProps {
  inferenceMs: number;
  animate: boolean;
  animationKey?: string | number;
}

const PULSE_BARS = 18;

export function TelemetryPulseScale({
  inferenceMs,
  animate,
  animationKey,
}: TelemetryPulseScaleProps) {
  const norm = Math.max(
    0.08,
    Math.min(1, Math.log10(Math.max(1, inferenceMs) + 1) / Math.log10(101)),
  );
  const litBars = Math.max(2, Math.round(norm * PULSE_BARS));

  return (
    <div key={animationKey} className="studio-pulse-scale" aria-hidden="true">
      {Array.from({ length: PULSE_BARS }, (_, idx) => {
        const active = idx < litBars;
        const heightPct = 36 + Math.round(((idx + 1) / PULSE_BARS) * 64);
        return (
          <span
            key={idx}
            className={`studio-pulse-scale__bar${active ? ' studio-pulse-scale__bar--active' : ''}${
              animate && active ? ' studio-pulse-scale__bar--animate' : ''
            }`}
            style={
              {
                height: `${heightPct}%`,
                '--cell-delay': `${160 + idx * 20}ms`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/* ============================================================================
   5. Comparison Visuals — Dumbbell + Rectangular Confidence, Latency, Load, Tokens
   ============================================================================ */

export interface ComparisonMetricRow {
  id: string;
  indexLabel: string;
  modelName: string;
  label: 'positive' | 'negative';
  confidencePct: number;
  inferenceMs: number;
  modelLoadMs: number;
  device: string;
  tokenCount: number;
  maxLength: number;
  truncated: boolean;
}

function formatAxisMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  if (ms >= 100) return `${ms.toFixed(0)} ms`;
  if (ms >= 10) return `${ms.toFixed(1)} ms`;
  return `${ms.toFixed(2)} ms`;
}

export function ConfidenceComparisonViz({
  rows,
  animate,
  animationKey,
}: {
  rows: readonly ComparisonMetricRow[];
  animate: boolean;
  animationKey?: string | number;
}) {
  const maxConf = Math.max(...rows.map((r) => r.confidencePct));
  const minConf = Math.min(...rows.map((r) => r.confidencePct));
  const spread = maxConf - minConf;

  return (
    <div key={animationKey} className="studio-viz-stack">
      {/* 0–100% Dumbbell spread track */}
      <div
        className="studio-dumbbell"
        aria-label={`Confidence spread from ${minConf.toFixed(1)}% to ${maxConf.toFixed(1)}%`}
      >
        <div className="studio-dumbbell__head">
          <span className="studio-muted">Spread across selected runs</span>
          <span className="studio-accent-ink mono">{spread.toFixed(2)} pp range</span>
        </div>
        <div className="studio-dumbbell__track">
          <div
            className={`studio-dumbbell__span${animate ? ' studio-dumbbell__span--animate' : ''}`}
            style={{
              left: `${minConf}%`,
              width: `${Math.max(1.2, spread)}%`,
            }}
          />
          {rows.map((row, idx) => {
            const isPeak = row.confidencePct === maxConf;
            return (
              <span
                key={row.id}
                className={`studio-dumbbell__node${isPeak ? ' studio-dumbbell__node--peak' : ''}${
                  animate ? ' studio-dumbbell__node--animate' : ''
                }`}
                style={
                  {
                    left: `${row.confidencePct}%`,
                    '--node-delay': `${260 + idx * 65}ms`,
                  } as CSSProperties
                }
                title={`${row.indexLabel} ${row.modelName}: ${row.confidencePct.toFixed(2)}%`}
              />
            );
          })}
        </div>
      </div>

      {/* Substantial 46px horizontal rectangular slabs */}
      <div className="studio-slab-list">
        {rows.map((row, idx) => {
          const isPeak = row.confidencePct === maxConf;
          const showPeakTag = isPeak && spread >= 0.05;
          return (
            <div key={row.id} className="studio-slab-row">
              <div
                className={`studio-slab-bar-bed${isPeak ? ' studio-slab-bar-bed--on-primary' : ''}`}
                role="progressbar"
                aria-label={`${row.indexLabel} ${row.modelName} confidence`}
                aria-valuenow={Number(row.confidencePct.toFixed(2))}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={`${row.confidencePct.toFixed(2)}%`}
              >
                <div
                  className={`studio-slab-bar ${
                    isPeak ? 'studio-slab-bar--primary' : 'studio-slab-bar--secondary'
                  }${animate ? ' studio-slab-bar--animate' : ''}`}
                  style={
                    {
                      width: `${Math.max(6, row.confidencePct)}%`,
                      '--bar-delay': `${200 + idx * 70}ms`,
                      '--bar-duration': '640ms',
                    } as CSSProperties
                  }
                />
                <span
                  className={`studio-slab-polarity studio-slab-polarity--${row.label}`}
                  aria-hidden="true"
                />
                <div className="studio-slab-overlay">
                  <div className="studio-slab-overlay__left">
                    <span className="studio-slab-overlay__idx mono">{row.indexLabel}</span>
                    <span className="studio-slab-overlay__name">{row.modelName}</span>
                    {showPeakTag ? <span className="studio-slab-tag">Peak</span> : null}
                  </div>
                  <span className="studio-slab-overlay__val mono">
                    <AnimatedNumber
                      value={row.confidencePct}
                      format={(n) => `${n.toFixed(2)}%`}
                      animate={animate}
                      animationKey={animationKey}
                      durationMs={660}
                      delayMs={200 + idx * 70}
                    />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="studio-axis-ruler mono" aria-hidden="true">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

export function LatencyComparisonViz({
  rows,
  animate,
  animationKey,
}: {
  rows: readonly ComparisonMetricRow[];
  animate: boolean;
  animationKey?: string | number;
}) {
  const minMs = Math.min(...rows.map((r) => r.inferenceMs));
  const maxMs = Math.max(0.01, ...rows.map((r) => r.inferenceMs));
  const safeMin = Math.max(0.001, minMs);

  return (
    <div key={animationKey} className="studio-viz-stack">
      <div className="studio-latency-list">
        {rows.map((row, idx) => {
          const isFastest = row.inferenceMs === minMs;
          const pct = (row.inferenceMs / maxMs) * 100;
          const ratio = row.inferenceMs / safeMin;
          return (
            <div key={row.id} className="studio-latency-item">
              <div className="studio-load-item__head">
                <div className="studio-slab-overlay__left">
                  <span className="studio-slab-overlay__idx mono">{row.indexLabel}</span>
                  <span className="studio-slab-overlay__name">{row.modelName}</span>
                  {isFastest ? (
                    <span className="studio-state-tag studio-state-tag--warm mono">Fastest</span>
                  ) : ratio >= 1.05 ? (
                    <span className="studio-slab-delta mono">{ratio.toFixed(1)}×</span>
                  ) : null}
                </div>
                <span
                  className={`studio-latency-val mono${isFastest ? ' studio-accent-ink' : ''}`}
                >
                  <AnimatedNumber
                    value={row.inferenceMs}
                    format={(n) => `${n.toFixed(2)} ms`}
                    animate={animate}
                    animationKey={animationKey}
                    durationMs={640}
                    delayMs={230 + idx * 70}
                  />
                </span>
              </div>

              <div
                className="studio-latency-bed"
                role="progressbar"
                aria-label={`${row.indexLabel} ${row.modelName} inference latency`}
                aria-valuenow={Number(row.inferenceMs.toFixed(2))}
                aria-valuemin={0}
                aria-valuemax={Number(maxMs.toFixed(2))}
                aria-valuetext={`${row.inferenceMs.toFixed(2)} milliseconds`}
              >
                <div
                  className={`studio-latency-slab ${
                    isFastest ? 'studio-slab-bar--primary' : 'studio-slab-bar--muted'
                  }${animate ? ' studio-slab-bar--animate' : ''}`}
                  style={
                    {
                      width: `${Math.max(8, pct)}%`,
                      '--bar-delay': `${230 + idx * 70}ms`,
                      '--bar-duration': '620ms',
                    } as CSSProperties
                  }
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="studio-axis-ruler mono" aria-hidden="true">
        <span>0 ms (faster)</span>
        <span>{formatAxisMs(maxMs / 2)}</span>
        <span>{formatAxisMs(maxMs)}</span>
      </div>
    </div>
  );
}

export function ModelLoadComparisonViz({
  rows,
  animate,
  animationKey,
}: {
  rows: readonly ComparisonMetricRow[];
  animate: boolean;
  animationKey?: string | number;
}) {
  const coldRows = rows.filter((r) => r.modelLoadMs > 0);
  const maxLoadMs = coldRows.length > 0 ? Math.max(...coldRows.map((r) => r.modelLoadMs)) : 0;

  return (
    <div key={animationKey} className="studio-viz-stack">
      <div className="studio-load-list">
        {rows.map((row, idx) => {
          const isCached = row.modelLoadMs === 0;
          const pct = maxLoadMs > 0 ? (row.modelLoadMs / maxLoadMs) * 100 : 0;

          return (
            <div key={row.id} className="studio-load-item">
              <div className="studio-load-item__head">
                <div className="studio-slab-overlay__left">
                  <span className="studio-slab-overlay__idx mono">{row.indexLabel}</span>
                  <span className="studio-slab-overlay__name">{row.modelName}</span>
                </div>
                {isCached ? (
                  <span className="studio-state-tag studio-state-tag--warm mono">
                    <Zap size={11} strokeWidth={2.2} aria-hidden="true" />
                    <span>Warm cache · 0.0 ms</span>
                  </span>
                ) : (
                  <span className="studio-state-tag studio-state-tag--cold mono">
                    <Flame size={11} strokeWidth={2.2} aria-hidden="true" />
                    <AnimatedNumber
                      value={row.modelLoadMs}
                      format={(n) => `Cold · ${n.toFixed(1)} ms`}
                      animate={animate}
                      animationKey={animationKey}
                      durationMs={680}
                      delayMs={260 + idx * 70}
                    />
                  </span>
                )}
              </div>

              {isCached ? (
                <div className="studio-load-cached-rail">
                  <span className="studio-load-cached-rail__node" aria-hidden="true" />
                  <span className="studio-load-cached-rail__copy">
                    Weights resident on {row.device.toUpperCase()} — zero load overhead
                  </span>
                </div>
              ) : (
                <div
                  className="studio-load-cold-bed"
                  role="progressbar"
                  aria-label={`${row.indexLabel} ${row.modelName} cold model load time`}
                  aria-valuenow={Number(row.modelLoadMs.toFixed(1))}
                  aria-valuemin={0}
                  aria-valuemax={Number(maxLoadMs.toFixed(1))}
                  aria-valuetext={`${row.modelLoadMs.toFixed(1)} milliseconds cold load`}
                >
                  <div
                    className={`studio-load-cold-slab${animate ? ' studio-slab-bar--animate' : ''}`}
                    style={
                      {
                        width: `${Math.max(12, pct)}%`,
                        '--bar-delay': `${260 + idx * 70}ms`,
                        '--bar-duration': '660ms',
                      } as CSSProperties
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="studio-axis-ruler mono" aria-hidden="true">
        {maxLoadMs > 0 ? (
          <>
            <span>0 ms (cached)</span>
            <span>{formatAxisMs(maxLoadMs / 2)}</span>
            <span>{formatAxisMs(maxLoadMs)}</span>
          </>
        ) : (
          <>
            <span>0.0 ms load across all runs</span>
            <span>Independent of inference latency</span>
          </>
        )}
      </div>
    </div>
  );
}

export function TokenComparisonViz({
  rows,
  animate,
  animationKey,
}: {
  rows: readonly ComparisonMetricRow[];
  animate: boolean;
  animationKey?: string | number;
}) {
  return (
    <div key={animationKey} className="studio-viz-stack">
      <div className="studio-token-comp-list">
        {rows.map((row, idx) => {
          const pct = Math.min(100, (row.tokenCount / Math.max(1, row.maxLength)) * 100);
          return (
            <div key={row.id} className="studio-token-comp-row">
              <div className="studio-load-item__head">
                <div className="studio-slab-overlay__left">
                  <span className="studio-slab-overlay__idx mono">{row.indexLabel}</span>
                  <span className="studio-slab-overlay__name">{row.modelName}</span>
                  {row.truncated ? (
                    <span className="studio-state-tag studio-state-tag--cold mono">
                      <AlertTriangle size={10} strokeWidth={2.2} aria-hidden="true" />
                      <span>Truncated</span>
                    </span>
                  ) : null}
                </div>
                <span className="studio-token-comp-val mono">
                  <AnimatedNumber
                    value={row.tokenCount}
                    format={(n) => `${Math.round(n)} / ${row.maxLength}`}
                    animate={animate}
                    animationKey={animationKey}
                    durationMs={620}
                    delayMs={240 + idx * 70}
                  />
                  <span className="studio-muted"> ({pct.toFixed(0)}%)</span>
                </span>
              </div>

              <TokenStripMatrix
                tokenCount={row.tokenCount}
                maxLength={row.maxLength}
                truncated={row.truncated}
                animate={animate}
                animationKey={animationKey}
                baseDelayMs={240 + idx * 75}
              />
            </div>
          );
        })}
      </div>

      <div className="studio-axis-ruler mono" aria-hidden="true">
        <span>0% of each model&apos;s max_length</span>
        <span>50%</span>
        <span>100% cap</span>
      </div>
    </div>
  );
}
