import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import { VISUAL_EFFORT_CONFIG, type VisualEffort } from '../../types/sentiment';

const MAX_REMEMBERED_KEYS = 64;
const animatedEntranceKeys = new Set<string>();
const lastSettledByScope = new Map<string, string>();
let revisionCounter = 0;

function rememberAnimatedKey(key: string): void {
  if (animatedEntranceKeys.has(key)) return;
  if (animatedEntranceKeys.size >= MAX_REMEMBERED_KEYS) {
    const oldest = animatedEntranceKeys.values().next().value;
    if (oldest !== undefined) {
      animatedEntranceKeys.delete(oldest);
    }
  }
  animatedEntranceKeys.add(key);
}

/**
 * Legacy single-flag entrance gate (retained for backwards compatibility).
 */
export function useShouldAnimateEntrance(viewKey: string, reducedMotion: boolean): boolean {
  const [state, setState] = useState<{ key: string; animate: boolean }>(() => ({
    key: viewKey,
    animate: !reducedMotion && !animatedEntranceKeys.has(viewKey),
  }));

  if (state.key !== viewKey) {
    const nextAnimate = !reducedMotion && !animatedEntranceKeys.has(viewKey);
    setState({ key: viewKey, animate: nextAnimate });
  }

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setTimeout(() => {
      rememberAnimatedKey(viewKey);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [viewKey, reducedMotion]);

  if (reducedMotion) return false;
  return state.key === viewKey ? state.animate : !animatedEntranceKeys.has(viewKey);
}

export interface ViewMotionLifecycle {
  /** True on initial page/card mount for an unseen entry; false when swapping data in-place or returning to unchanged state. */
  animateCards: boolean;
  /** True when entering a new view OR switching to a different run / comparison set. */
  animateData: boolean;
  /** Stable key for charts & counters; only increments when data genuinely changes, never on unrelated rerenders. */
  dataKey: string;
}

/**
 * Coordinated animation lifecycle separating card container entrance from
 * data/chart reveals:
 * - Initial entry to a new run or comparison set: plays card stagger + border sweep + chart/number reveals.
 * - Switching runs or editing comparison selection in-place: keeps cards steady while cleanly re-triggering chart & number reveals.
 * - Returning to the exact same already-settled result/comparison: settles immediately without needless replay.
 * - Unrelated rerenders (theme toggle, Copy button, Expand, sidebar toggle): never restarts animations.
 * - React 18 StrictMode safe via delayed settlement marking.
 */
export function useViewMotionLifecycle(
  scope: 'results' | 'compare',
  itemKey: string,
  reducedMotion: boolean,
): ViewMotionLifecycle {
  const scopeItemKey = `${scope}:${itemKey}`;
  const prevItemRef = useRef<string | null>(null);
  const lifecycleRef = useRef<ViewMotionLifecycle | null>(null);

  if (reducedMotion) {
    prevItemRef.current = itemKey;
    lifecycleRef.current = {
      animateCards: false,
      animateData: false,
      dataKey: `${scopeItemKey}:static`,
    };
  } else if (lifecycleRef.current === null) {
    // Initial mount of this view
    const alreadySeen = animatedEntranceKeys.has(scopeItemKey);
    const sameAsLastSettled = lastSettledByScope.get(scope) === itemKey;
    const shouldReplayInitial = !alreadySeen || !sameAsLastSettled;

    prevItemRef.current = itemKey;
    lifecycleRef.current = {
      animateCards: !alreadySeen,
      animateData: shouldReplayInitial,
      dataKey: shouldReplayInitial
        ? `${scopeItemKey}:r${++revisionCounter}`
        : `${scopeItemKey}:settled`,
    };
  } else if (prevItemRef.current !== itemKey) {
    // Selected run or comparison selection changed while staying on this view
    prevItemRef.current = itemKey;
    lifecycleRef.current = {
      animateCards: false,
      animateData: true,
      dataKey: `${scopeItemKey}:r${++revisionCounter}`,
    };
  }

  useEffect(() => {
    if (reducedMotion) return undefined;
    // Delay recording settlement so React 18 StrictMode's instant mount/unmount
    // cycle in development never suppresses the first real entrance animation.
    const timer = window.setTimeout(() => {
      rememberAnimatedKey(scopeItemKey);
      lastSettledByScope.set(scope, itemKey);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [scope, scopeItemKey, itemKey, reducedMotion]);

  return lifecycleRef.current;
}

/**
 * Shared Dark & Light theme calibration for both the vendor MagicBento grid
 * and the Comparison page's MagicBentoField surfaces.
 */
export function getMagicBentoGlowColor(theme: ThemeMode): string {
  return theme === 'dark' ? '#8B5CF6' : '#7C3AED';
}

export function getMagicBentoGlowRgb(theme: ThemeMode): string {
  return theme === 'dark' ? '139, 92, 246' : '124, 58, 237';
}

export function getMagicBentoThemeVars(
  theme: ThemeMode,
  visualEffort: VisualEffort,
  radius = 20,
): CSSProperties {
  const effortConfig = VISUAL_EFFORT_CONFIG[visualEffort];
  const spotlightSize = Math.max(180, effortConfig.spotlightRadius);
  const borderSize = Math.round(spotlightSize * 0.78);

  const glowAlpha =
    visualEffort === 'low'
      ? theme === 'dark'
        ? 0.48
        : 0.4
      : visualEffort === 'extra-max'
        ? theme === 'dark'
          ? 0.92
          : 0.76
        : theme === 'dark'
          ? 0.78
          : 0.62;

  const spotAlpha =
    visualEffort === 'low'
      ? theme === 'dark'
        ? 0.045
        : 0.03
      : visualEffort === 'extra-max'
        ? theme === 'dark'
          ? 0.115
          : 0.072
        : theme === 'dark'
          ? 0.08
          : 0.05;

  return {
    '--mb-surface': 'var(--studio-card-surface)',
    '--mb-edge': 'var(--border-subtle)',
    '--mb-highlight':
      theme === 'dark' ? 'rgba(255, 255, 255, 0.055)' : 'rgba(255, 255, 255, 0.95)',
    '--mb-shadow': 'var(--shadow-card)',
    '--mb-ink': 'var(--text-primary)',
    '--mb-muted': 'var(--text-secondary)',
    '--mb-focus': 'var(--accent-purple)',
    '--mb-glow-rgb': getMagicBentoGlowRgb(theme),
    '--mb-accent-rgb': getMagicBentoGlowRgb(theme),
    '--mb-radius': `${radius}px`,
    '--mb-spot-size': `${spotlightSize}px`,
    '--mb-border-size': `${borderSize}px`,
    '--mb-glow-alpha': glowAlpha,
    '--mb-spot-alpha': spotAlpha,
  } as CSSProperties;
}
