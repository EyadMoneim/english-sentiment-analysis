import { useMemo, type CSSProperties } from 'react';
import { BarChart3, Plus } from 'lucide-react';
import MagicBento, { type MagicBentoItem } from '../vendor/MagicBento';
import type { ThemeMode } from '../../hooks/useTheme';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import {
  VISUAL_EFFORT_CONFIG,
  type ModelInfo,
  type SessionRunRecord,
  type VisualEffort,
} from '../../types/sentiment';
import {
  getMagicBentoGlowColor,
  getMagicBentoThemeVars,
  useViewMotionLifecycle,
} from '../motion/bentoMotion';
import { VerdictCard } from './bento-cards/VerdictCard';
import { ProbabilityChartCard } from './bento-cards/ProbabilityChartCard';
import { LatencyCard } from './bento-cards/LatencyCard';
import { TokenBudgetCard } from './bento-cards/TokenBudgetCard';
import { ModelProvenanceCard } from './bento-cards/ModelProvenanceCard';
import { ExcerptActionsCard } from './bento-cards/ExcerptActionsCard';

interface ResultsBentoViewProps {
  run: SessionRunRecord;
  backendModels: readonly ModelInfo[];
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

export function ResultsBentoView({
  run,
  backendModels,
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
  const coarse = useCoarsePointer();
  const { animateCards, animateData, dataKey } = useViewMotionLifecycle(
    'results',
    run.id,
    reducedMotion,
  );
  const glowColor = getMagicBentoGlowColor(theme);

  const items = useMemo<MagicBentoItem[]>(
    () => [
      {
        id: 'verdict',
        colSpan: 3,
        rowSpan: 1,
        content: (
          <VerdictCard
            prediction={run.prediction}
            reviewText={run.text}
            animate={animateData}
            animationKey={dataKey}
          />
        ),
      },
      {
        id: 'latency',
        colSpan: 2,
        rowSpan: 1,
        content: (
          <LatencyCard
            prediction={run.prediction}
            animate={animateData}
            animationKey={dataKey}
          />
        ),
      },
      {
        id: 'probabilities',
        colSpan: 3,
        rowSpan: 1,
        content: (
          <ProbabilityChartCard
            prediction={run.prediction}
            animate={animateData}
            animationKey={dataKey}
          />
        ),
      },
      {
        id: 'tokens',
        colSpan: 2,
        rowSpan: 1,
        content: (
          <TokenBudgetCard
            prediction={run.prediction}
            reviewText={run.text}
            animate={animateData}
            animationKey={dataKey}
          />
        ),
      },
      {
        id: 'provenance',
        colSpan: 2,
        rowSpan: 1,
        content: (
          <ModelProvenanceCard
            prediction={run.prediction}
            backendModels={backendModels}
            onOpenModelSpecs={onOpenModelSpecs}
          />
        ),
      },
      {
        id: 'excerpt',
        colSpan: 3,
        rowSpan: 1,
        content: (
          <ExcerptActionsCard
            reviewText={run.text}
            timestamp={run.timestamp}
            isSelectedForCompare={isSelectedForCompare}
            onToggleCompare={onToggleCompare}
            onEditAndRerun={onEditAndRerun}
            onNewAnalysis={onNewAnalysis}
            animate={animateData}
            animationKey={dataKey}
          />
        ),
      },
    ],
    [
      run,
      backendModels,
      animateData,
      dataKey,
      isSelectedForCompare,
      onOpenModelSpecs,
      onToggleCompare,
      onEditAndRerun,
      onNewAnalysis,
    ],
  );

  const bentoStyle = useMemo<CSSProperties>(
    () => ({
      ...getMagicBentoThemeVars(theme, visualEffort, 22),
      gridAutoRows: 'minmax(256px, auto)',
    }),
    [theme, visualEffort],
  );

  return (
    <section
      className={`results-stage${animateCards ? ' results-stage--animate' : ''}`}
      aria-label="Sentiment analysis results"
    >
      <header className="studio-masthead">
        <div className="studio-masthead__left">
          <div className="studio-masthead__kicker">
            <span className="studio-live-dot" aria-hidden="true" />
            <span>{run.prediction.model_display_name}</span>
            <span className="studio-sep" aria-hidden="true">/</span>
            <span className="mono">{run.prediction.device.toUpperCase()}</span>
            <span className="studio-sep" aria-hidden="true">/</span>
            <span className="mono">{run.timestamp}</span>
          </div>
          <h1 className="studio-masthead__title">Sentiment Analysis Report</h1>
        </div>

        <div className="results-toolbar__actions">
          {canOpenComparison ? (
            <button type="button" className="studio-btn" onClick={onOpenComparison}>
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
      </header>

      <div className="studio-bento-host" data-sweep={animateCards ? 'active' : undefined}>
        <MagicBento
          key={reducedMotion ? 'rm' : 'm'}
          className="studio-bento"
          items={items}
          columns={5}
          rowHeight={256}
          gap={16}
          radius={22}
          theme={theme}
          glowColor={glowColor}
          textAutoHide={false}
          enableBorderGlow={!reducedMotion && !coarse}
          enableSpotlight={!reducedMotion && !coarse}
          spotlightRadius={effortConfig.spotlightRadius}
          enableStars={!reducedMotion && !coarse && effortConfig.enableStars}
          particleCount={effortConfig.particleCount}
          enableTilt={!reducedMotion && !coarse && effortConfig.enableTilt}
          enableMagnetism={!reducedMotion && !coarse && effortConfig.enableMagnetism}
          clickEffect={!reducedMotion && !coarse}
          intro={animateCards}
          disableAnimations={reducedMotion}
          style={bentoStyle}
        />
      </div>
    </section>
  );
}
