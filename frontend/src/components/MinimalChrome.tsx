import { Moon, PanelLeft, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { HealthResponse } from '../types/sentiment';
import { DeveloperOrbTrigger, type PortalOrigin } from './developers/DeveloperOrbTrigger';

interface MinimalChromeProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  savedRunCount: number;
  health: HealthResponse | null;
  healthError: string | null;
  isLoadingHealth: boolean;
  onRefreshHealth: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  reducedMotion: boolean;
  onOpenDevelopers: (origin: PortalOrigin) => void;
}

function getHealthDescriptor(
  health: HealthResponse | null,
  healthError: string | null,
  isLoadingHealth: boolean,
): { dotClass: string; label: string; title: string } {
  if (isLoadingHealth && !health) {
    return {
      dotClass: 'health-dot--loading',
      label: 'Checking',
      title: 'Checking local FastAPI backend health (/api/health)…',
    };
  }
  if (healthError || !health) {
    return {
      dotClass: 'health-dot--offline',
      label: 'Offline',
      title: `${healthError ?? 'Local backend unreachable.'} Click to retry.`,
    };
  }
  if (health.status !== 'ok' || !health.model_available) {
    return {
      dotClass: 'health-dot--degraded',
      label: 'Degraded',
      title: `${health.model_error ?? 'Local model checkpoint unavailable.'} Click to refresh.`,
    };
  }
  const deviceLabel = health.device.toUpperCase();
  const stateNote =
    health.model_loaded && health.loaded_models.length > 0
      ? `loaded: ${health.loaded_models.join(', ')}`
      : 'lazy-load ready';
  return {
    dotClass: 'health-dot--ok',
    label: deviceLabel,
    title: `Local backend healthy (${deviceLabel}, ${stateNote}). Click to refresh.`,
  };
}

export function MinimalChrome({
  sidebarOpen,
  onToggleSidebar,
  savedRunCount,
  health,
  healthError,
  isLoadingHealth,
  onRefreshHealth,
  theme,
  onToggleTheme,
  reducedMotion,
  onOpenDevelopers,
}: MinimalChromeProps) {
  const healthMeta = getHealthDescriptor(health, healthError, isLoadingHealth);

  return (
    <header className="minimal-chrome">
      <div className="minimal-chrome__group">
        <button
          type="button"
          className="chrome-btn"
          aria-label={sidebarOpen ? 'Close session sidebar' : 'Open session sidebar'}
          aria-expanded={sidebarOpen}
          aria-controls="session-sidebar"
          onClick={onToggleSidebar}
        >
          <PanelLeft size={16} strokeWidth={1.8} aria-hidden="true" />
          {savedRunCount > 0 ? (
            <span className="chrome-btn__badge" aria-label={`${savedRunCount} saved runs`}>
              {savedRunCount}
            </span>
          ) : null}
        </button>

        <DeveloperOrbTrigger onOpen={onOpenDevelopers} reducedMotion={reducedMotion} />
      </div>

      <div className="minimal-chrome__group">
        <button
          type="button"
          className="health-dot-btn"
          onClick={onRefreshHealth}
          title={healthMeta.title}
          aria-label={healthMeta.title}
        >
          <span className={`health-dot ${healthMeta.dotClass}`} aria-hidden="true" />
          <span className="health-dot-btn__label">{healthMeta.label}</span>
        </button>

        <button
          type="button"
          className="chrome-btn chrome-btn--icon"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? (
            <Sun size={15} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Moon size={15} strokeWidth={1.8} aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
