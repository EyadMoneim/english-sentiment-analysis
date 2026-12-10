import { useMemo, type CSSProperties } from 'react';
import { BarChart3, Plus } from 'lucide-react';
import MagicBento, { type MagicBentoItem } from '../vendor/MagicBento';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  VISUAL_EFFORT_CONFIG,
  type SessionRunRecord,
  type VisualEffort,
} from '../../types/sentiment';
import { VerdictCard } from './bento-cards/VerdictCard';
import { ProbabilityChartCard } from './bento-cards/ProbabilityChartCard';
import { LatencyCard } from './bento-cards/LatencyCard';
import { TokenBudgetCard } from './bento-cards/TokenBudgetCard';
import { ModelProvenanceCard } from './bento-cards/ModelProvenanceCard';
import { ExcerptActionsCard } from './bento-cards/ExcerptActionsCard';

interface ResultsBentoViewProps {
  run: SessionRunRecord;
  theme: ThemeMode;
  visualEffort: VisualEffort;
  reducedMotion: boolean;
  isSelectedForCompare: boolean;
  canOpenComparison: boolean;
  compareCount: number;
  onToggleCompare: () => void;
  onOpenComparison: () => void;
  onEditAndRerun: () => void;
  onNewAnalysis: () => void;
  onOpenModelSpecs: () => void;
}

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

export function ResultsBentoView({
  run,
  theme,
  visualEffort,
  reducedMotion,
  isSelectedForCompare,
  canOpenComparison,
  compareCount,
  onToggleCompare,
  onOpenComparison,
  onEditAndRerun,
  onNewAnalysis,
  onOpenModelSpecs,
}: ResultsBentoViewProps) {
  const effortConfig = VISUAL_EFFORT_CONFIG[visualEffort];
  const coarse = isCoarsePointer();
  const glowColor = theme === 'dark' ? '#8B5CF6' : '#7C3AED';

  const items = useMemo<MagicBentoItem[]>(
    () => [
      {
        id: 'verdict',
        colSpan: 2,
        rowSpan: 1,
        content: <VerdictCard prediction={run.prediction} reviewText={run.text} />,
      },
      {
        id: 'latency',
        colSpan: 1,
        rowSpan: 1,
        content: <LatencyCard prediction={run.prediction} />,
      },
      {
        id: 'probabilities',
        colSpan: 2,
        rowSpan: 1,
        content: <ProbabilityChartCard prediction={run.prediction} />,
      },
      {
        id: 'tokens',
        colSpan: 1,
        rowSpan: 1,
        content: <TokenBudgetCard prediction={run.prediction} reviewText={run.text} />,
      },
      {
        id: 'provenance',
        colSpan: 1,
        rowSpan: 1,
        content: (
          <ModelProvenanceCard
            prediction={run.prediction}
            onOpenModelSpecs={onOpenModelSpecs}
          />
        ),
      },
      {
        id: 'excerpt',
        colSpan: 2,
        rowSpan: 1,
        content: (
          <ExcerptActionsCard
            reviewText={run.text}
            timestamp={run.timestamp}
            isSelectedForCompare={isSelectedForCompare}
            onToggleCompare={onToggleCompare}
            onEditAndRerun={onEditAndRerun}
            onNewAnalysis={onNewAnalysis}
          />
        ),
      },
    ],
    [
      run,
      isSelectedForCompare,
      onOpenModelSpecs,
      onToggleCompare,
      onEditAndRerun,
      onNewAnalysis,
    ],
  );

  const bentoStyle = useMemo(
    () =>
      ({
        '--mb-surface': 'var(--bg-surface)',
        '--mb-edge': 'var(--border-subtle)',
        '--mb-highlight':
          theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.9)',
        '--mb-shadow': 'var(--shadow-card)',
        '--mb-ink': 'var(--text-primary)',
        '--mb-muted': 'var(--text-secondary)',
        '--mb-focus': 'var(--accent-purple)',
        '--mb-glow-alpha':
          visualEffort === 'low'
            ? theme === 'dark'
              ? 0.52
              : 0.42
            : visualEffort === 'extra-max'
              ? theme === 'dark'
                ? 1
                : 0.85
              : theme === 'dark'
                ? 0.85
                : 0.65,
        '--mb-spot-alpha':
          visualEffort === 'low'
            ? theme === 'dark'
              ? 0.05
              : 0.035
            : visualEffort === 'extra-max'
              ? theme === 'dark'
                ? 0.13
                : 0.085
              : theme === 'dark'
                ? 0.09
                : 0.055,
        gridAutoRows: 'minmax(232px, auto)',
      }) as CSSProperties,
    [theme, visualEffort],
  );

  return (
    <section className="results-stage" aria-label="Sentiment analysis results">
      <div className="results-toolbar">
        <div className="results-toolbar__left">
          <span className="mono">{run.prediction.model_display_name}</span>
          <span aria-hidden="true">·</span>
          <span className="mono">{run.timestamp}</span>
        </div>

        <div className="results-toolbar__actions">
          {canOpenComparison ? (
            <button
              type="button"
              className="studio-btn"
              onClick={onOpenComparison}
            >
              <BarChart3 size={14} strokeWidth={1.9} aria-hidden="true" />
              <span>Compare ({compareCount})</span>
            </button>
          ) : null}

          <button
            type="button"
            className="studio-btn studio-btn--primary"
            onClick={onNewAnalysis}
          >
            <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>New Analysis</span>
          </button>
        </div>
      </div>

      <MagicBento
        key={run.id}
        className="studio-bento"
        items={items}
        columns={3}
        rowHeight={232}
        gap={14}
        radius={20}
        theme={theme}
        glowColor={glowColor}
        textAutoHide={false}
        enableBorderGlow={!reducedMotion}
        enableSpotlight={!reducedMotion && !coarse}
        spotlightRadius={effortConfig.spotlightRadius}
        enableStars={!reducedMotion && !coarse && effortConfig.enableStars}
        particleCount={effortConfig.particleCount}
        enableTilt={!reducedMotion && !coarse && effortConfig.enableTilt}
        enableMagnetism={!reducedMotion && !coarse && effortConfig.enableMagnetism}
        clickEffect={!reducedMotion}
        intro={!reducedMotion}
        disableAnimations={reducedMotion}
        style={bentoStyle}
      />
    </section>
  );
}
