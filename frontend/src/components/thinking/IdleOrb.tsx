import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import type { VisualEffort } from '../../types/sentiment';

export interface IdleOrbHandle {
  pulse: (charCount: number) => void;
  reset: () => void;
}

interface IdleOrbProps {
  visualEffort: VisualEffort;
  isAwakening: boolean;
  reducedMotion: boolean;
}

interface HalftoneDot {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

interface DotRing {
  ring: number;
  dots: HalftoneDot[];
}

/**
 * Generates concentric spherical halftone rings on a 64x64 viewBox
 * so each ring can orbit independently around the center.
 */
function buildSphericalRings(): DotRing[] {
  const cx = 32;
  const cy = 32;
  const maxRadius = 24.5;

  const ringSpecs = [
    { radius: 6.2, count: 6, baseR: 1.45, baseOpacity: 0.94 },
    { radius: 12.2, count: 12, baseR: 1.28, baseOpacity: 0.82 },
    { radius: 18.2, count: 18, baseR: 1.08, baseOpacity: 0.62 },
    { radius: 23.8, count: 24, baseR: 0.88, baseOpacity: 0.38 },
  ];

  return ringSpecs.map((spec, idx) => {
    const dots: HalftoneDot[] = [];
    const offset = idx % 2 === 1 ? Math.PI / spec.count : 0;
    for (let i = 0; i < spec.count; i += 1) {
      const angle = (i / spec.count) * Math.PI * 2 + offset;
      const x = cx + Math.cos(angle) * spec.radius;
      const y = cy + Math.sin(angle) * spec.radius;
      const lightBias = (-Math.cos(angle) - Math.sin(angle)) * 0.08;
      const normDist = spec.radius / maxRadius;
      const opacity = Math.max(
        0.2,
        Math.min(0.96, spec.baseOpacity + lightBias * (1 - normDist * 0.4)),
      );
      dots.push({
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        r: spec.baseR,
        opacity: Number(opacity.toFixed(2)),
      });
    }
    return { ring: idx + 1, dots };
  });
}

function setOrbitPlaybackRate(container: HTMLElement | null, rate: number): void {
  if (!container || typeof container.getAnimations !== 'function') return;
  for (const anim of container.getAnimations({ subtree: true })) {
    const target =
      anim.effect && 'target' in anim.effect ? (anim.effect as KeyframeEffect).target : null;
    if (!(target instanceof Element)) continue;
    if (
      target.classList.contains('idle-orb__ring') ||
      target.classList.contains('idle-orb__orbit') ||
      target.classList.contains('idle-orb__orbit-spin')
    ) {
      if (typeof anim.updatePlaybackRate === 'function') {
        anim.updatePlaybackRate(rate);
      } else {
        anim.playbackRate = rate;
      }
    }
  }
}

export const IdleOrb = forwardRef<IdleOrbHandle, IdleOrbProps>(function IdleOrb(
  { visualEffort, isAwakening, reducedMotion },
  ref,
) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const kickRef = useRef<HTMLDivElement | null>(null);
  const pulseARef = useRef<HTMLSpanElement | null>(null);
  const pulseBRef = useRef<HTMLSpanElement | null>(null);
  const pulseToggleRef = useRef(false);
  const calmTimerRef = useRef<number | null>(null);
  const lastStrokeAtRef = useRef<number>(0);
  const cadenceRef = useRef<number>(0);

  const rings = useMemo(() => buildSphericalRings(), []);

  useEffect(() => {
    if (reducedMotion) {
      setOrbitPlaybackRate(wrapRef.current, 1);
    }
  }, [reducedMotion]);

  useEffect(() => {
    return () => {
      if (calmTimerRef.current !== null) {
        window.clearTimeout(calmTimerRef.current);
      }
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      pulse(charCount: number) {
        const wrap = wrapRef.current;
        if (!wrap) return;

        if (calmTimerRef.current !== null) {
          window.clearTimeout(calmTimerRef.current);
          calmTimerRef.current = null;
        }

        if (charCount <= 0) {
          cadenceRef.current = 0;
          delete wrap.dataset.typing;
          wrap.style.setProperty('--typing-energy', '0');
          setOrbitPlaybackRate(wrap, 1);
          return;
        }

        const now = performance.now();
        const delta = now - lastStrokeAtRef.current;
        lastStrokeAtRef.current = now;

        // Track typing cadence smoothly (fast bursts raise excitement up to 1.0)
        const burstBoost = delta < 220 ? 0.24 : delta < 450 ? 0.14 : 0.08;
        cadenceRef.current = Math.min(1, cadenceRef.current * 0.72 + burstBoost + 0.22);
        const lengthFactor = Math.min(0.45, Math.log10(charCount + 3) * 0.2);
        const energy = Math.min(1, Math.max(0.42, cadenceRef.current * 0.7 + lengthFactor));

        wrap.dataset.typing = 'true';
        wrap.style.setProperty('--typing-energy', energy.toFixed(2));

        if (!reducedMotion) {
          // Smoothly accelerate existing CSS orbital animations without angle reset
          const orbitRate = 2.2 + energy * 2.4;
          setOrbitPlaybackRate(wrap, orbitRate);

          // Crisp keystroke kinetic bounce + micro-twist on the core
          const kickEl = kickRef.current;
          if (kickEl && typeof kickEl.animate === 'function') {
            const twist = pulseToggleRef.current ? 7 : -7;
            kickEl.animate(
              [
                { transform: `scale(${(1.11 + energy * 0.07).toFixed(3)}) rotate(${twist}deg)` },
                { transform: 'scale(1) rotate(0deg)' },
              ],
              {
                duration: 280,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              },
            );
          }

          // Alternate between two ripple rings so fast typing creates overlapping waves
          pulseToggleRef.current = !pulseToggleRef.current;
          const ringEl = pulseToggleRef.current ? pulseARef.current : pulseBRef.current;
          if (ringEl && typeof ringEl.animate === 'function') {
            ringEl.animate(
              [
                { opacity: 0.62, transform: 'scale(0.86)' },
                { opacity: 0, transform: `scale(${(1.55 + energy * 0.32).toFixed(2)})` },
              ],
              {
                duration: 560,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              },
            );
          }
        }

        calmTimerRef.current = window.setTimeout(() => {
          cadenceRef.current = 0;
          if (wrapRef.current) {
            delete wrapRef.current.dataset.typing;
            wrapRef.current.style.setProperty('--typing-energy', '0');
            setOrbitPlaybackRate(wrapRef.current, 1);
          }
          calmTimerRef.current = null;
        }, 1050);
      },
      reset() {
        cadenceRef.current = 0;
        if (calmTimerRef.current !== null) {
          window.clearTimeout(calmTimerRef.current);
          calmTimerRef.current = null;
        }
        if (wrapRef.current) {
          delete wrapRef.current.dataset.typing;
          wrapRef.current.style.setProperty('--typing-energy', '0');
          setOrbitPlaybackRate(wrapRef.current, 1);
        }
      },
    }),
    [reducedMotion],
  );

  return (
    <div className="idle-orb-stage" aria-hidden="true">
      <div
        ref={wrapRef}
        className={`idle-orb${isAwakening ? ' idle-orb--awakening' : ''}`}
        data-effort={visualEffort}
      >
        <span className="idle-orb__halo" />
        <span ref={pulseARef} className="idle-orb__pulse" />
        <span ref={pulseBRef} className="idle-orb__pulse" />

        {/* Tilted orbital tracks with glowing satellite nodes */}
        <div className="idle-orb__orbits">
          <div className="idle-orb__orbit idle-orb__orbit--a">
            <div className="idle-orb__orbit-spin idle-orb__orbit-spin--a">
              <span className="idle-orb__satellite idle-orb__satellite--primary" />
              <span className="idle-orb__satellite idle-orb__satellite--secondary" />
            </div>
          </div>
          <div className="idle-orb__orbit idle-orb__orbit--b">
            <div className="idle-orb__orbit-spin idle-orb__orbit-spin--b">
              <span className="idle-orb__satellite idle-orb__satellite--tertiary" />
            </div>
          </div>
        </div>

        <div className="idle-orb__core">
          <div ref={kickRef} className="idle-orb__kick">
            <svg
              className="idle-orb__svg"
              width="76"
              height="76"
              viewBox="0 0 64 64"
              fill="none"
            >
              <defs>
                <radialGradient id="idle-orb-core-glow" cx="45%" cy="42%" r="55%">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                  <stop offset="65%" stopColor="currentColor" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="32" cy="32" r="27" fill="url(#idle-orb-core-glow)" />
              <circle className="idle-orb__center-dot" cx="32" cy="32" r="1.75" fill="currentColor" />

              {rings.map(({ ring, dots }) => (
                <g key={ring} className={`idle-orb__ring idle-orb__ring--r${ring}`}>
                  {dots.map((dot, idx) => (
                    <circle
                      key={idx}
                      cx={dot.x}
                      cy={dot.y}
                      r={dot.r}
                      fill="currentColor"
                      fillOpacity={dot.opacity}
                    />
                  ))}
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
});
