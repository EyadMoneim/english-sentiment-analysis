import { useRef } from 'react';

export interface PortalOrigin {
  x: number;
  y: number;
}

interface DeveloperOrbTriggerProps {
  onOpen: (origin: PortalOrigin) => void;
  reducedMotion: boolean;
}

/**
 * Miniature glowing orbital entry point placed subtly in Sentiment Studio's
 * Home Screen chrome. Captures its viewport coordinates on click so the
 * transition expands smoothly from the orb into the full Developer Universe.
 */
export function DeveloperOrbTrigger({ onOpen, reducedMotion }: DeveloperOrbTriggerProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const handleClick = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    const origin: PortalOrigin = rect
      ? {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        }
      : {
          x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 0,
          y: 26,
        };
    onOpen(origin);
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`dev-orb-trigger${reducedMotion ? ' dev-orb-trigger--reduced' : ''}`}
      onClick={handleClick}
      aria-label="Enter Developer Universe — explore the team behind Sentiment Studio"
      title="Developer Universe"
    >
      <span className="dev-orb-trigger__orb" aria-hidden="true">
        <span className="dev-orb-trigger__aura" />
        <span className="dev-orb-trigger__ring">
          <span className="dev-orb-trigger__satellite" />
        </span>
        <span className="dev-orb-trigger__core" />
      </span>
      <span className="dev-orb-trigger__label">Developers</span>
    </button>
  );
}
