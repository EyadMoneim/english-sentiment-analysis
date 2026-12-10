import { useEffect } from 'react';
import { BarChart3, Cpu, Trash2, X } from 'lucide-react';
import { MAX_COMPARISON_RUNS, type SessionRunRecord } from '../../types/sentiment';

interface SessionSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  runs: SessionRunRecord[];
  activeRunId: string | null;
  compareIds: string[];
  onSelectRun: (run: SessionRunRecord) => void;
  onRemoveRun: (id: string) => void;
  onClearRuns: () => void;
  onToggleCompareId: (id: string) => void;
  onOpenComparison: () => void;
  onOpenModelSpecs: () => void;
}

export function SessionSidebar({
  isOpen,
  onClose,
  runs,
  activeRunId,
  compareIds,
  onSelectRun,
  onRemoveRun,
  onClearRuns,
  onToggleCompareId,
  onOpenComparison,
  onOpenModelSpecs,
}: SessionSidebarProps) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const canCompare = compareIds.length >= 2;

  return (
    <>
      <div
        className={`sidebar-backdrop${isOpen ? ' sidebar-backdrop--open' : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />

      <aside
        id="session-sidebar"
        className={`session-sidebar${isOpen ? ' session-sidebar--open' : ''}`}
        aria-label="Session history and comparison"
        aria-hidden={!isOpen}
      >
        <div className="sidebar-head">
          <h2 className="sidebar-title">Session Runs ({runs.length})</h2>
          <button
            type="button"
            className="chrome-btn chrome-btn--icon"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={15} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar-compare-bar">
          <button
            type="button"
            className={`studio-btn${canCompare ? ' studio-btn--primary' : ''}`}
            disabled={!canCompare}
            onClick={onOpenComparison}
          >
            <BarChart3 size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Compare Selected ({compareIds.length})</span>
          </button>
          <p className="sidebar-compare-bar__hint">
            {runs.length < 2
              ? 'Run at least 2 local analyses to compare side by side.'
              : `Check 2–${MAX_COMPARISON_RUNS} saved runs to compare locally (zero backend calls).`}
          </p>
        </div>

        <div className="sidebar-list-wrap">
          {runs.length === 0 ? (
            <div className="sidebar-empty">
              No saved analyses yet. Submitted reviews are stored locally in this browser session.
            </div>
          ) : (
            <ul className="sidebar-run-list" role="list">
              {runs.map((run) => {
                const isPositive = run.prediction.label === 'positive';
                const isActive = run.id === activeRunId;
                const isChecked = compareIds.includes(run.id);
                const confPct = `${(run.prediction.confidence * 100).toFixed(1)}%`;

                return (
                  <li
                    key={run.id}
                    className={`sidebar-run${isChecked ? ' sidebar-run--compared' : isActive ? ' sidebar-run--active' : ''}`}
                  >
                    <input
                      type="checkbox"
                      className="sidebar-run__check"
                      checked={isChecked}
                      onChange={() => onToggleCompareId(run.id)}
                      aria-label={`Select run for comparison: ${run.text.slice(0, 48)}`}
                    />

                    <button
                      type="button"
                      className="sidebar-run__select"
                      onClick={() => onSelectRun(run)}
                    >
                      <div className="sidebar-run__top">
                        <span
                          className={`polarity-dot polarity-dot--${isPositive ? 'positive' : 'negative'}`}
                          aria-hidden="true"
                        />
                        <span
                          className={`sidebar-run__verdict sidebar-run__verdict--${isPositive ? 'positive' : 'negative'}`}
                        >
                          {isPositive ? 'Positive' : 'Negative'}
                        </span>
                        <span className="sidebar-run__stats">
                          {confPct} · {run.prediction.inference_time_ms.toFixed(1)} ms
                        </span>
                      </div>

                      <span className="sidebar-run__excerpt">{run.text}</span>
                      <span className="sidebar-run__meta">
                        {run.prediction.model_display_name} · {run.prediction.token_count}/
                        {run.prediction.max_length} tok · {run.timestamp}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="sidebar-run__delete"
                      onClick={() => onRemoveRun(run.id)}
                      aria-label="Delete saved run"
                      title="Delete saved run"
                    >
                      <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-footer__row">
            <button
              type="button"
              className="studio-btn sidebar-footer__btn"
              onClick={onOpenModelSpecs}
            >
              <Cpu size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>Model Specs</span>
            </button>

            <button
              type="button"
              className="studio-btn"
              disabled={runs.length === 0}
              onClick={onClearRuns}
              title="Clear all saved session runs"
            >
              Clear Session
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
