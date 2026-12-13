import { useEffect } from 'react';
import type { PortalOrigin } from './DeveloperOrbTrigger';

export type PortalTransitionPhase = 'idle' | 'entering' | 'exiting';

interface DeveloperPortalOverlayProps {
  phase: PortalTransitionPhase;
  origin: PortalOrigin | null;
  reducedMotion: boolean;
  onComplete: () => void;
}

/**
 * Connected orbital portal transition that expands smoothly from the clicked
 * Home Screen Developer Orb into the full Developer Universe (and gently
 * dissolves on return). Animates transform and opacity only.
 */
export function DeveloperPortalOverlay({
  phase,
  origin,
  reducedMotion,
  onComplete,
}: DeveloperPortalOverlayProps) {
  useEffect(() => {
    if (phase === 'idle') return undefined;
    const durationMs = reducedMotion ? 160 : phase === 'entering' ? 420 : 280;
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion, onComplete]);

  if (phase === 'idle') return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const startX = origin ? origin.x - vw / 2 : 0;
  const startY = origin ? origin.y - vh / 2 : -vh * 0.42;

  return (
    <div
      className={`dev-portal dev-portal--${phase}${reducedMotion ? ' dev-portal--reduced' : ''}`}
      style={
        {
          '--portal-dx': `${Math.round(startX)}px`,
          '--portal-dy': `${Math.round(startY)}px`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <span className="dev-portal__veil" />
      <span className="dev-portal__ring dev-portal__ring--outer" />
      <span className="dev-portal__ring dev-portal__ring--inner" />
      <span className="dev-portal__seed" />
    </div>
  );
}
