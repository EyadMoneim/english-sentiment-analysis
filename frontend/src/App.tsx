import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiRequestError, predictSentiment } from './api/sentimentApi';
import { MinimalChrome } from './components/MinimalChrome';
import { ModelSpecsModal } from './components/ModelSpecsModal';
import type { PortalOrigin } from './components/developers/DeveloperOrbTrigger';
import {
  DeveloperPortalOverlay,
  type PortalTransitionPhase,
} from './components/developers/DeveloperPortalOverlay';
import { DeveloperUniversePage } from './components/developers/DeveloperUniversePage';
import './components/developers/developers.css';
import { PromptDock } from './components/prompt/PromptDock';
import { ResultsBentoView } from './components/results/ResultsBentoView';
import { ComparisonView } from './components/sidebar/ComparisonView';
import { SessionSidebar } from './components/sidebar/SessionSidebar';
import { IdleOrb, type IdleOrbHandle } from './components/thinking/IdleOrb';
import { ThinkingStage } from './components/thinking/ThinkingStage';
import { TEAM_MODEL_REGISTRY } from './data/modelSpecs';
import { useBackendHealth } from './hooks/useBackendHealth';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useSessionHistory } from './hooks/useSessionHistory';
import { useTheme } from './hooks/useTheme';
import {
  MAX_REVIEW_CHARS,
  VISUAL_EFFORT_CONFIG,
  type ActiveWorkspace,
  type AnalysisPhase,
  type SessionRunRecord,
  type VisualEffort,
} from './types/sentiment';

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { health, models, healthError, isLoadingHealth, refreshHealth, syncFromPrediction } =
    useBackendHealth();
  const {
    runs,
    compareIds,
    addRun,
    removeRun,
    clearRuns,
    toggleCompareId,
  } = useSessionHistory();

  const [phase, setPhase] = useState<AnalysisPhase>('idle');
  const [isOrbExiting, setIsOrbExiting] = useState(false);
  const [workspace, setWorkspace] = useState<ActiveWorkspace>('analyze');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [specsModalOpen, setSpecsModalOpen] = useState(false);
  const [portalPhase, setPortalPhase] = useState<PortalTransitionPhase>('idle');
  const [portalOrigin, setPortalOrigin] = useState<PortalOrigin | null>(null);
  const portalSwapTimerRef = useRef<number | null>(null);

  const [reviewText, setReviewText] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('distilbert');
  const [visualEffort, setVisualEffort] = useState<VisualEffort>('high');
  const [activeRun, setActiveRun] = useState<SessionRunRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const runSequenceRef = useRef(0);
  const idleOrbRef = useRef<IdleOrbHandle | null>(null);

  useEffect(() => {
    if (models.length > 0) {
      const current = models.find((m) => m.id === selectedModelId);
      if (current && current.enabled && current.available) {
        return;
      }
      const preferredDefault =
        models.find((m) => m.id === health?.default_model_id && m.enabled && m.available) ??
        models.find((m) => m.enabled && m.available);
      if (preferredDefault && preferredDefault.id !== selectedModelId) {
        setSelectedModelId(preferredDefault.id);
      }
      return;
    }
    if (health?.default_model_id && !selectedModelId) {
      setSelectedModelId(health.default_model_id);
    }
  }, [models, health?.default_model_id, selectedModelId]);

  const selectedModelName = useMemo(() => {
    const live = models.find((m) => m.id === selectedModelId);
    if (live) return live.display_name;
    const staticEntry = TEAM_MODEL_REGISTRY.find((m) => m.id === selectedModelId);
    return staticEntry?.displayName ?? selectedModelId;
  }, [models, selectedModelId]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (portalSwapTimerRef.current !== null) {
        window.clearTimeout(portalSwapTimerRef.current);
      }
    };
  }, []);

  const comparedRuns = useMemo(() => {
    const byId = new Map(runs.map((run) => [run.id, run]));
    return compareIds
      .map((id) => byId.get(id))
      .filter((item): item is SessionRunRecord => Boolean(item));
  }, [runs, compareIds]);

  const cancelInFlight = useCallback(() => {
    runSequenceRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    idleOrbRef.current?.reset();
    setIsOrbExiting(false);
    setPhase('idle');
  }, []);

  const handleNewAnalysis = useCallback(() => {
    runSequenceRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    idleOrbRef.current?.reset();
    setIsOrbExiting(false);
    setErrorMessage(null);
    setReviewText('');
    setWorkspace('analyze');
    setPhase('idle');
  }, []);

  const handleEditAndRerun = useCallback(() => {
    if (!activeRun) return;
    setErrorMessage(null);
    setReviewText(activeRun.text);
    setWorkspace('analyze');
    setPhase('idle');
  }, [activeRun]);

  useEffect(() => {
    if (
      workspace !== 'analyze' ||
      phase !== 'results' ||
      sidebarOpen ||
      specsModalOpen
    ) {
      return undefined;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleNewAnalysis();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspace, phase, sidebarOpen, specsModalOpen, handleNewAnalysis]);

  const handleChangeReview = useCallback(
    (next: string) => {
      setReviewText(next);
      idleOrbRef.current?.pulse(next.length);
      if (errorMessage) {
        setErrorMessage(null);
      }
      if (phase === 'error') {
        setPhase('idle');
      }
    },
    [errorMessage, phase],
  );

  const handleSubmit = useCallback(
    (submittedText: string): boolean => {
      const rawText = reviewText || submittedText;
      const trimmed = rawText.trim();

      if (!trimmed) {
        setErrorMessage('Enter an English movie review before analyzing.');
        setPhase('error');
        return false;
      }

      if (rawText.length > MAX_REVIEW_CHARS) {
        setErrorMessage(
          `Review exceeds the ${MAX_REVIEW_CHARS.toLocaleString()} character limit. Shorten the text and try again.`,
        );
        setPhase('error');
        return false;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++runSequenceRef.current;

      const effortCfg = VISUAL_EFFORT_CONFIG[visualEffort];
      const squeezeMs = reducedMotion ? 0 : effortCfg.squeezeMs;
      const dwellMs = reducedMotion ? 0 : effortCfg.dwellMs;
      const orbExitMs = reducedMotion ? 0 : 220;

      setErrorMessage(null);
      setWorkspace('analyze');
      setIsOrbExiting(false);

      // Fire real local FastAPI request immediately (never includes visualEffort)
      const predictionPromise = predictSentiment(rawText, selectedModelId, controller.signal);

      void (async () => {
        if (squeezeMs > 0) {
          setPhase('squeezing');
          await sleep(squeezeMs, controller.signal);
          if (controller.signal.aborted || seq !== runSequenceRef.current) return;
        }

        setPhase('thinking');
        const thinkingStartedAt = performance.now();

        try {
          const result = await predictionPromise;
          if (controller.signal.aborted || seq !== runSequenceRef.current) return;

          // Presentation-only dwell floor; never modifies inference_time_ms or model_load_time_ms
          const elapsed = performance.now() - thinkingStartedAt;
          const remainingDwell = Math.max(0, dwellMs - elapsed);
          if (remainingDwell > 0) {
            await sleep(remainingDwell, controller.signal);
            if (controller.signal.aborted || seq !== runSequenceRef.current) return;
          }

          if (orbExitMs > 0) {
            setIsOrbExiting(true);
            await sleep(orbExitMs, controller.signal);
            if (controller.signal.aborted || seq !== runSequenceRef.current) return;
          }

          const saved = addRun(trimmed, result);
          syncFromPrediction(result);
          setActiveRun(saved);
          setReviewText('');
          setIsOrbExiting(false);
          setPhase('results');
        } catch (err) {
          if (controller.signal.aborted || seq !== runSequenceRef.current) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;

          setIsOrbExiting(false);
          if (err instanceof ApiRequestError) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage('An unexpected error occurred while requesting a prediction.');
          }
          setPhase('error');
        } finally {
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
        }
      })();

      return true;
    },
    [
      reviewText,
      selectedModelId,
      visualEffort,
      reducedMotion,
      addRun,
      syncFromPrediction,
    ],
  );

  const handleSelectRunFromSidebar = useCallback((run: SessionRunRecord) => {
    runSequenceRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsOrbExiting(false);
    setErrorMessage(null);
    setActiveRun(run);
    setWorkspace('analyze');
    setPhase('results');
    setSidebarOpen(false);
  }, []);

  const handleRemoveRun = useCallback(
    (id: string) => {
      removeRun(id);
      if (activeRun?.id === id) {
        setActiveRun(null);
        if (workspace === 'analyze' && phase === 'results') {
          setPhase('idle');
        }
      }
    },
    [removeRun, activeRun, workspace, phase],
  );

  const handleClearRuns = useCallback(() => {
    clearRuns();
    setActiveRun(null);
    if (workspace === 'compare') {
      setWorkspace('analyze');
      setPhase('idle');
    } else if (phase === 'results') {
      setPhase('idle');
    }
  }, [clearRuns, workspace, phase]);

  const handleOpenComparison = useCallback(() => {
    setSidebarOpen(false);
    setWorkspace('compare');
  }, []);

  const handleBackFromComparison = useCallback(() => {
    setWorkspace('analyze');
    if (activeRun) {
      setPhase('results');
    } else {
      setPhase('idle');
    }
  }, [activeRun]);

  const handleOpenDevelopers = useCallback(
    (origin: PortalOrigin) => {
      if (portalSwapTimerRef.current !== null) {
        window.clearTimeout(portalSwapTimerRef.current);
      }
      setSidebarOpen(false);
      setSpecsModalOpen(false);
      setPortalOrigin(origin);
      setPortalPhase('entering');

      const swapDelayMs = reducedMotion ? 60 : 190;
      portalSwapTimerRef.current = window.setTimeout(() => {
        setWorkspace('developers');
        portalSwapTimerRef.current = null;
      }, swapDelayMs);
    },
    [reducedMotion],
  );

  const handleExitDevelopers = useCallback(() => {
    if (portalSwapTimerRef.current !== null) {
      window.clearTimeout(portalSwapTimerRef.current);
    }
    setPortalPhase('exiting');

    const swapDelayMs = reducedMotion ? 60 : 120;
    portalSwapTimerRef.current = window.setTimeout(() => {
      setWorkspace('analyze');
      portalSwapTimerRef.current = null;
    }, swapDelayMs);
  }, [reducedMotion]);

  const handlePortalComplete = useCallback(() => {
    setPortalPhase('idle');
  }, []);

  const isBusy = phase === 'squeezing' || phase === 'thinking';
  const showDockGlow =
    workspace === 'analyze' && (phase === 'idle' || phase === 'squeezing' || phase === 'error');

  return (
    <div className="studio-shell">
      <div className="ambient-backdrop" aria-hidden="true">
        <span className="ambient-backdrop__depth" />
        <span className="ambient-backdrop__aura" />
        {showDockGlow ? <span className="ambient-backdrop__dock-glow" /> : null}
        <span className="ambient-backdrop__grain" />
      </div>

      {workspace !== 'developers' ? (
        <MinimalChrome
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          savedRunCount={runs.length}
          health={health}
          healthError={healthError}
          isLoadingHealth={isLoadingHealth}
          onRefreshHealth={() => void refreshHealth()}
          theme={theme}
          onToggleTheme={toggleTheme}
          reducedMotion={reducedMotion}
          onOpenDevelopers={handleOpenDevelopers}
        />
      ) : null}

      <main className="studio-main">
        {workspace === 'developers' ? (
          <DeveloperUniversePage
            theme={theme}
            onToggleTheme={toggleTheme}
            reducedMotion={reducedMotion}
            onExitToHome={handleExitDevelopers}
          />
        ) : workspace === 'compare' ? (
          <ComparisonView
            runs={comparedRuns}
            backendModels={models}
            theme={theme}
            visualEffort={visualEffort}
            reducedMotion={reducedMotion}
            onBackToAnalysis={handleBackFromComparison}
            onOpenSidebar={() => setSidebarOpen(true)}
            onInspectRun={handleSelectRunFromSidebar}
            onRemoveFromComparison={toggleCompareId}
          />
        ) : phase === 'thinking' ? (
          <ThinkingStage
            health={health}
            selectedModelId={selectedModelId}
            selectedModelName={selectedModelName}
            visualEffort={visualEffort}
            theme={theme}
            reducedMotion={reducedMotion}
            isExiting={isOrbExiting}
            onCancel={cancelInFlight}
          />
        ) : phase === 'results' && activeRun ? (
          <ResultsBentoView
            run={activeRun}
            backendModels={models}
            theme={theme}
            visualEffort={visualEffort}
            reducedMotion={reducedMotion}
            isSelectedForCompare={compareIds.includes(activeRun.id)}
            canOpenComparison={compareIds.length >= 2}
            compareCount={compareIds.length}
            onToggleCompare={() => toggleCompareId(activeRun.id)}
            onOpenComparison={handleOpenComparison}
            onEditAndRerun={handleEditAndRerun}
            onNewAnalysis={handleNewAnalysis}
            onOpenModelSpecs={() => setSpecsModalOpen(true)}
          />
        ) : (
          <section className="idle-stage" aria-label="Sentiment analysis composer">
            <IdleOrb
              ref={idleOrbRef}
              visualEffort={visualEffort}
              isAwakening={phase === 'squeezing'}
              reducedMotion={reducedMotion}
            />
            <PromptDock
              value={reviewText}
              onChange={handleChangeReview}
              selectedModelId={selectedModelId}
              onSelectModel={setSelectedModelId}
              visualEffort={visualEffort}
              onChangeVisualEffort={setVisualEffort}
              onSubmit={handleSubmit}
              isSqueezing={phase === 'squeezing'}
              isBusy={isBusy}
              onCancel={cancelInFlight}
              errorMessage={errorMessage}
              health={health}
              backendModels={models}
              healthError={healthError}
              onRetryHealth={() => void refreshHealth()}
              theme={theme}
            />
          </section>
        )}
      </main>

      <SessionSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        runs={runs}
        activeRunId={activeRun?.id ?? null}
        compareIds={compareIds}
        onSelectRun={handleSelectRunFromSidebar}
        onRemoveRun={handleRemoveRun}
        onClearRuns={handleClearRuns}
        onToggleCompareId={toggleCompareId}
        onOpenComparison={handleOpenComparison}
        onOpenModelSpecs={() => {
          setSidebarOpen(false);
          setSpecsModalOpen(true);
        }}
      />

      <ModelSpecsModal
        isOpen={specsModalOpen}
        onClose={() => setSpecsModalOpen(false)}
        backendModels={models}
      />

      <DeveloperPortalOverlay
        phase={portalPhase}
        origin={portalOrigin}
        reducedMotion={reducedMotion}
        onComplete={handlePortalComplete}
      />
    </div>
  );
}
