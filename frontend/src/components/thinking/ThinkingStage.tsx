import { ThinkingOrb } from 'thinking-orbs';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  VISUAL_EFFORT_CONFIG,
  type HealthResponse,
  type VisualEffort,
} from '../../types/sentiment';

interface ThinkingStageProps {
  health: HealthResponse | null;
  selectedModelId: string;
  selectedModelName: string;
  visualEffort: VisualEffort;
  theme: ThemeMode;
  reducedMotion: boolean;
  isExiting?: boolean;
  onCancel: () => void;
}

export function ThinkingStage({
  health,
  selectedModelId,
  selectedModelName,
  visualEffort,
  theme,
  reducedMotion,
  isExiting = false,
  onCancel,
}: ThinkingStageProps) {
  const isTargetLoaded = health ? health.loaded_models.includes(selectedModelId) : false;
  const isSwitching = Boolean(
    health && health.loaded_models.length > 0 && !isTargetLoaded,
  );
  const statusText = isSwitching
    ? `Switching to local ${selectedModelName} weights…`
    : health && !isTargetLoaded
      ? `Loading local ${selectedModelName} weights…`
      : 'Analyzing sentiment…';
  const deviceLabel = health?.device ? health.device.toUpperCase() : 'LOCAL';
  const effortConfig = VISUAL_EFFORT_CONFIG[visualEffort];
  const orbTint = theme === 'dark' ? '#8B5CF6' : '#7C3AED';

  return (
    <section
      className={`thinking-stage${isExiting ? ' thinking-stage--exiting' : ''}`}
      data-effort={visualEffort}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="thinking-stage__orb-wrap">
        <span className="thinking-stage__halo" aria-hidden="true" />
        <div className="thinking-stage__canvas-host">
          <ThinkingOrb
            state="connecting"
            size={64}
            theme={theme}
            color={orbTint}
            speed={effortConfig.orbSpeed}
            dots={effortConfig.orbDots}
            paused={reducedMotion}
            aria-label={statusText}
          />
        </div>
      </div>

      <p className="thinking-stage__caption">{statusText}</p>
      <p className="thinking-stage__meta">
        {selectedModelName} · {deviceLabel} · Effort: {effortConfig.label}
      </p>

      <button type="button" className="thinking-stage__cancel" onClick={onCancel}>
        Cancel
      </button>
    </section>
  );
}
