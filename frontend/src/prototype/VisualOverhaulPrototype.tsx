import { useEffect, useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { VisualEffort } from '../types/sentiment';
import {
  PROTOTYPE_ANALYSIS_SCENARIOS,
  PROTOTYPE_COMPARISON_SETS,
  PROTOTYPE_MODELS,
} from './prototypeData';
import { AnalysisResultsPrototype } from './AnalysisResultsPrototype';
import { ModelComparisonPrototype } from './ModelComparisonPrototype';
import './prototype.css';

type PrototypeView = 'results' | 'compare';
type AnalysisScenarioKey = keyof typeof PROTOTYPE_ANALYSIS_SCENARIOS;
type CompareSetKey = keyof typeof PROTOTYPE_COMPARISON_SETS;

function readQueryParam(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

/**
 * Isolated Phase 1 Visual Overhaul Prototype host.
 * Accessible via `/?prototype=bento-studio` without modifying the production app at `/`.
 * Supports query parameters (`view`, `theme`, `scenario`, `compareSet`, `reduced`, `hidebar`)
 * for instant inspection across Dark/Light themes, desktop/mobile, and reduced motion.
 */
export function VisualOverhaulPrototype() {
  const osReducedMotion = useReducedMotion();

  const [view, setView] = useState<PrototypeView>(() =>
    readQueryParam('view') === 'compare' ? 'compare' : 'results',
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readQueryParam('theme') === 'light' ? 'light' : 'dark',
  );
  const [scenario, setScenario] = useState<AnalysisScenarioKey>(() => {
    const q = readQueryParam('scenario');
    return q && q in PROTOTYPE_ANALYSIS_SCENARIOS
      ? (q as AnalysisScenarioKey)
      : 'positive-warm';
  });
  const [compareSet, setCompareSet] = useState<CompareSetKey>(() => {
    const q = readQueryParam('compareSet');
    return q && q in PROTOTYPE_COMPARISON_SETS ? (q as CompareSetKey) : 'multi-review';
  });
  const [forceReduced, setForceReduced] = useState<boolean>(
    () => readQueryParam('reduced') === '1',
  );
  const [effort, setEffort] = useState<VisualEffort>('high');
  const [replayNonce, setReplayNonce] = useState(0);
  const hideBar = readQueryParam('hidebar') === '1';

  const reducedMotion = osReducedMotion || forceReduced;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const activeRun = PROTOTYPE_ANALYSIS_SCENARIOS[scenario].run;
  const activeRuns = PROTOTYPE_COMPARISON_SETS[compareSet].runs;

  return (
    <div className="studio-shell proto-shell">
      <div className="ambient-backdrop" aria-hidden="true">
        <span className="ambient-backdrop__depth" />
        <span className="ambient-backdrop__aura" />
        <span className="ambient-backdrop__grain" />
      </div>

      {!hideBar ? (
        <nav className="proto-dock" aria-label="Prototype review controls">
          <div className="proto-dock__group">
            <span className="proto-dock__brand mono">PROTOTYPE · BENTO LAB × EDITORIAL</span>

            <div className="proto-segmented" role="tablist" aria-label="Prototype page">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'results'}
                className={`proto-segmented__btn${view === 'results' ? ' is-active' : ''}`}
                onClick={() => setView('results')}
              >
                01 Analysis Results
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'compare'}
                className={`proto-segmented__btn${view === 'compare' ? ' is-active' : ''}`}
                onClick={() => setView('compare')}
              >
                02 Model Comparison
              </button>
            </div>
          </div>

          <div className="proto-dock__group">
            {view === 'results' ? (
              <select
                className="proto-select"
                aria-label="Analysis scenario"
                value={scenario}
                onChange={(e) => setScenario(e.target.value as AnalysisScenarioKey)}
              >
                {(
                  Object.entries(PROTOTYPE_ANALYSIS_SCENARIOS) as [
                    AnalysisScenarioKey,
                    { label: string },
                  ][]
                ).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            ) : (
              <select
                className="proto-select"
                aria-label="Comparison dataset"
                value={compareSet}
                onChange={(e) => setCompareSet(e.target.value as CompareSetKey)}
              >
                {(
                  Object.entries(PROTOTYPE_COMPARISON_SETS) as [CompareSetKey, { label: string }][]
                ).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            )}

            <select
              className="proto-select"
              aria-label="Visual effort"
              value={effort}
              onChange={(e) => setEffort(e.target.value as VisualEffort)}
            >
              <option value="low">Effort: Low</option>
              <option value="high">Effort: High</option>
              <option value="extra-max">Effort: Extra Max</option>
            </select>

            <button
              type="button"
              id="proto-replay-btn"
              className="studio-btn studio-btn--subtle"
              onClick={() => setReplayNonce((n) => n + 1)}
              title="Replay entrance, border sweep, and data animations"
            >
              <RotateCcw size={13} strokeWidth={2} aria-hidden="true" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              className={`studio-btn studio-btn--subtle${forceReduced ? ' studio-btn--primary' : ''}`}
              onClick={() => setForceReduced((prev) => !prev)}
            >
              <span>{forceReduced ? 'Motion: Reduced' : 'Motion: Full'}</span>
            </button>

            <button
              type="button"
              id="proto-theme-btn"
              className="chrome-btn chrome-btn--icon"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? (
                <Sun size={15} strokeWidth={1.9} aria-hidden="true" />
              ) : (
                <Moon size={15} strokeWidth={1.9} aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>
      ) : null}

      <main className="studio-main proto-main">
        {view === 'results' ? (
          <AnalysisResultsPrototype
            run={activeRun}
            backendModels={PROTOTYPE_MODELS}
            theme={theme}
            visualEffort={effort}
            reducedMotion={reducedMotion}
            replayNonce={replayNonce}
            onSwitchToComparison={() => setView('compare')}
          />
        ) : (
          <ModelComparisonPrototype
            runs={activeRuns}
            backendModels={PROTOTYPE_MODELS}
            theme={theme}
            visualEffort={effort}
            reducedMotion={reducedMotion}
            replayNonce={replayNonce}
            onSwitchToResults={() => setView('results')}
          />
        )}
      </main>
    </div>
  );
}
