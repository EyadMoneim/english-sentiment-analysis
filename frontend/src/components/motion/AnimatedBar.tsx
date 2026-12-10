import type { CSSProperties } from 'react';

export type AnimatedBarVariant =
  | 'primary'
  | 'secondary'
  | 'warn'
  | 'load'
  | 'neutral';

interface AnimatedBarProps {
  /** Accurate 0–100 percentage width derived from real data. */
  percent: number;
  /** Minimum visible sliver width (only when percent > 0) so tiny real values remain legible. */
  minVisualPercent?: number;
  variant?: AnimatedBarVariant;
  animate?: boolean;
  delayMs?: number;
  durationMs?: number;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  valueNow?: number;
  valueMin?: number;
  valueMax?: number;
  valueText?: string;
  className?: string;
}

/**
 * GPU-composited horizontal data bar (`transform: scaleX(0 -> 1)`).
 * Never animates layout `width`; mathematically accurate visual fill.
 */
export function AnimatedBar({
  percent,
  minVisualPercent = 1.5,
  variant = 'primary',
  animate = true,
  delayMs = 160,
  durationMs = 580,
  size = 'md',
  ariaLabel,
  valueNow,
  valueMin = 0,
  valueMax = 100,
  valueText,
  className = '',
}: AnimatedBarProps) {
  const clamped = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  const visualPct = clamped > 0 ? Math.max(minVisualPercent, clamped) : 0;

  const fillStyle = {
    width: `${visualPct}%`,
    '--bar-delay': `${Math.max(0, delayMs)}ms`,
    '--bar-duration': `${Math.max(120, durationMs)}ms`,
  } as CSSProperties;

  const isProgressbar = ariaLabel !== undefined && valueNow !== undefined;

  return (
    <div
      className={`studio-bar-track studio-bar-track--${size} ${className}`.trim()}
      role={isProgressbar ? 'progressbar' : undefined}
      aria-label={isProgressbar ? ariaLabel : undefined}
      aria-valuenow={isProgressbar ? valueNow : undefined}
      aria-valuemin={isProgressbar ? valueMin : undefined}
      aria-valuemax={isProgressbar ? valueMax : undefined}
      aria-valuetext={isProgressbar ? valueText : undefined}
    >
      {visualPct > 0 ? (
        <div
          className={`studio-bar-fill studio-bar-fill--${variant}${animate ? ' studio-bar-fill--animate' : ''}`}
          style={fillStyle}
        />
      ) : null}
    </div>
  );
}
