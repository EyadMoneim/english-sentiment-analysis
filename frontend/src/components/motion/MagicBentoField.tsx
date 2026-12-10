import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useEffect,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react';
import type { ThemeMode } from '../../hooks/useTheme';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import { VISUAL_EFFORT_CONFIG, type VisualEffort } from '../../types/sentiment';
import { getMagicBentoThemeVars } from './bentoMotion';
import '../vendor/MagicBento.css';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface CardEntry {
  card: HTMLElement;
  cell: HTMLElement | null;
  order: number;
}

interface FieldContextValue {
  registerCard: (id: string, entry: CardEntry | null) => void;
  enableSpotlight: boolean;
  enableBorderGlow: boolean;
  animateIntro: boolean;
  staggerMs: number;
}

const MagicBentoFieldContext = createContext<FieldContextValue | null>(null);

interface CardMotionState {
  hot: number;
  active: boolean;
  written: Record<string, string>;
}

interface MagicBentoFieldProps {
  theme: ThemeMode;
  visualEffort: VisualEffort;
  reducedMotion: boolean;
  animateIntro?: boolean;
  staggerMs?: number;
  radius?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Shared MagicBento motion field for asymmetric and comparative layouts.
 * Reuses the exact MagicBento.css visual layers (`.magic-bento__light`,
 * `.magic-bento__rim`, `.magic-bento__border`), smooth cursor-following
 * spotlight, brief purple perimeter border sweep, and staggered entrance —
 * with Dual-Theme calibration, touch-device gating, and reduced-motion support.
 */
export function MagicBentoField({
  theme,
  visualEffort,
  reducedMotion,
  animateIntro = true,
  staggerMs = 55,
  radius = 22,
  className = '',
  style,
  children,
}: MagicBentoFieldProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const registryRef = useRef<Map<string, CardEntry>>(new Map());
  const coarse = useCoarsePointer();

  const motionEnabled = !reducedMotion;
  const pointerFxEnabled = motionEnabled && !coarse;
  const playIntro = motionEnabled && animateIntro;
  const spotlightRadius = VISUAL_EFFORT_CONFIG[visualEffort].spotlightRadius;

  const settingsRef = useRef({
    motionEnabled,
    pointerFxEnabled,
    playIntro,
    spotlightRadius,
    staggerMs,
  });
  settingsRef.current = {
    motionEnabled,
    pointerFxEnabled,
    playIntro,
    spotlightRadius,
    staggerMs,
  };

  const syncRef = useRef<(() => void) | null>(null);

  const registerCard = useCallback((id: string, entry: CardEntry | null) => {
    if (entry) {
      registryRef.current.set(id, entry);
    } else {
      registryRef.current.delete(id);
    }
    syncRef.current?.();
  }, []);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const pointer = { x: -1e5, y: -1e5, inside: false };
    const light = { x: -1e5, y: -1e5, near: 0, ready: false };
    const wave = { x: 0, y: 0, t: -1, duration: 0.92, reach: 900 };
    const states = new Map<HTMLElement, CardMotionState>();

    let bounds: DOMRect | null = null;
    let rects = new Map<HTMLElement, DOMRect>();
    let dirty = true;
    let raf = 0;
    let last = 0;
    let visible = true;
    let entered = !settingsRef.current.playIntro;
    let introTimer = 0;
    let settleTimer = 0;

    const stateFor = (el: HTMLElement): CardMotionState => {
      let st = states.get(el);
      if (!st) {
        st = { hot: 0, active: false, written: {} };
        states.set(el, st);
      }
      return st;
    };

    const write = (el: HTMLElement, st: CardMotionState, prop: string, val: string) => {
      if (st.written[prop] === val) return;
      st.written[prop] = val;
      el.style.setProperty(prop, val);
    };

    const measure = () => {
      dirty = false;
      bounds = root.getBoundingClientRect();
      rects = new Map();
      registryRef.current.forEach(({ card }) => {
        rects.set(card, card.getBoundingClientRect());
      });
    };

    const startWave = (x: number, y: number, duration: number) => {
      if (!settingsRef.current.motionEnabled || !bounds) return;
      wave.x = x;
      wave.y = y;
      wave.t = 0;
      wave.duration = duration;
      wave.reach =
        Math.max(
          Math.hypot(x - bounds.left, y - bounds.top),
          Math.hypot(x - bounds.right, y - bounds.top),
          Math.hypot(x - bounds.left, y - bounds.bottom),
          Math.hypot(x - bounds.right, y - bounds.bottom),
        ) + 160;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (dirty) measure();

      const s = settingsRef.current;
      let busy = false;

      const margin = s.spotlightRadius * 0.5;
      const near =
        s.pointerFxEnabled &&
        pointer.inside &&
        bounds &&
        pointer.x > bounds.left - margin &&
        pointer.x < bounds.right + margin &&
        pointer.y > bounds.top - margin &&
        pointer.y < bounds.bottom + margin
          ? 1
          : 0;

      if (!light.ready && near) {
        light.x = pointer.x;
        light.y = pointer.y;
        light.ready = true;
      }

      const follow = 1 - Math.exp(-dt / 0.055);
      light.x += (pointer.x - light.x) * follow;
      light.y += (pointer.y - light.y) * follow;

      const fade = 1 - Math.exp(-dt / (near > light.near ? 0.12 : 0.36));
      light.near += (near - light.near) * fade;
      if (Math.abs(near - light.near) < 0.002) light.near = near;
      else busy = true;

      if (
        s.pointerFxEnabled &&
        Math.abs(pointer.x - light.x) + Math.abs(pointer.y - light.y) > 0.35
      ) {
        busy = true;
      }

      let waveRadius = 0;
      let waveAlpha = 0;
      if (wave.t >= 0) {
        wave.t += dt;
        const progress = Math.min(1, wave.t / wave.duration);
        waveRadius = wave.reach * (1 - Math.pow(1 - progress, 2.2));
        waveAlpha = Math.pow(1 - progress, 1.35);
        if (progress >= 1) {
          wave.t = -1;
          waveAlpha = 0;
        } else {
          busy = true;
        }
      }

      registryRef.current.forEach(({ card }) => {
        const rect = rects.get(card);
        if (!rect) return;
        const st = stateFor(card);
        const lx = light.x - rect.left;
        const ly = light.y - rect.top;
        const px = pointer.x - rect.left;
        const py = pointer.y - rect.top;
        const inside =
          s.pointerFxEnabled &&
          pointer.inside &&
          entered &&
          px >= 0 &&
          py >= 0 &&
          px <= rect.width &&
          py <= rect.height;

        if (inside !== st.active) {
          st.active = inside;
          if (inside) card.dataset.active = '';
          else delete card.dataset.active;
        }

        const hotTarget = inside ? 1 : 0;
        st.hot += (hotTarget - st.hot) * (1 - Math.exp(-dt / (hotTarget > st.hot ? 0.14 : 0.3)));
        if (Math.abs(hotTarget - st.hot) < 0.002) st.hot = hotTarget;
        else busy = true;

        write(card, st, '--mb-x', `${lx.toFixed(1)}px`);
        write(card, st, '--mb-y', `${ly.toFixed(1)}px`);
        write(card, st, '--mb-near', (s.pointerFxEnabled ? light.near : 0).toFixed(3));
        write(card, st, '--mb-hot', st.hot.toFixed(3));
        write(card, st, '--mb-wx', `${(wave.x - rect.left).toFixed(1)}px`);
        write(card, st, '--mb-wy', `${(wave.y - rect.top).toFixed(1)}px`);
        write(card, st, '--mb-wr', `${waveRadius.toFixed(1)}px`);
        write(card, st, '--mb-wa', waveAlpha.toFixed(3));
      });

      if (busy && visible) {
        raf = window.requestAnimationFrame(frame);
      }
    };

    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = window.requestAnimationFrame(frame);
    };

    const revealCells = (staggered: boolean) => {
      const entries = Array.from(registryRef.current.values()).sort((a, b) => a.order - b.order);
      entries.forEach((entry, idx) => {
        const target = entry.cell ?? entry.card;
        target.style.setProperty(
          '--mb-delay',
          staggered ? `${Math.min(idx, 10) * settingsRef.current.staggerMs}ms` : '0ms',
        );
        target.dataset.state = 'in';
      });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!settingsRef.current.pointerFxEnabled || event.pointerType === 'touch') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      wake();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (event.relatedTarget) return;
      pointer.inside = false;
      wake();
    };

    const onScrollOrResize = () => {
      dirty = true;
      wake();
    };

    const resizeObserver = new ResizeObserver(onScrollOrResize);
    resizeObserver.observe(root);

    const visibilityObserver = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        dirty = true;
        wake();
      }
    });
    visibilityObserver.observe(root);

    syncRef.current = () => {
      dirty = true;
      if (entered) {
        revealCells(false);
      }
      wake();
    };

    if (settingsRef.current.playIntro) {
      entered = true;
      const enterRaf = window.requestAnimationFrame(() => {
        revealCells(true);
        measure();
        introTimer = window.setTimeout(() => {
          measure();
          if (bounds) {
            startWave(bounds.left, bounds.top, 0.92);
            wake();
          }
        }, 160);
        settleTimer = window.setTimeout(() => {
          registryRef.current.forEach(({ cell, card }) => {
            (cell ?? card).style.setProperty('--mb-delay', '0ms');
          });
        }, 1450);
      });

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('pointerout', onPointerOut);
      window.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true });
      window.addEventListener('resize', onScrollOrResize, { passive: true });

      return () => {
        window.cancelAnimationFrame(enterRaf);
        window.cancelAnimationFrame(raf);
        window.clearTimeout(introTimer);
        window.clearTimeout(settleTimer);
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerout', onPointerOut);
        window.removeEventListener('scroll', onScrollOrResize, { capture: true });
        window.removeEventListener('resize', onScrollOrResize);
        syncRef.current = null;
      };
    }

    revealCells(false);
    measure();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerout', onPointerOut);
    window.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(introTimer);
      window.clearTimeout(settleTimer);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('scroll', onScrollOrResize, { capture: true });
      window.removeEventListener('resize', onScrollOrResize);
      syncRef.current = null;
    };
  }, [playIntro, reducedMotion]);

  const themeVars = useMemo(
    () => getMagicBentoThemeVars(theme, visualEffort, radius),
    [theme, visualEffort, radius],
  );

  const contextValue = useMemo<FieldContextValue>(
    () => ({
      registerCard,
      enableSpotlight: pointerFxEnabled,
      enableBorderGlow: motionEnabled,
      animateIntro: playIntro,
      staggerMs,
    }),
    [registerCard, pointerFxEnabled, motionEnabled, playIntro, staggerMs],
  );

  return (
    <MagicBentoFieldContext.Provider value={contextValue}>
      <div
        ref={rootRef}
        className={`mb-field ${className}`.trim()}
        data-motion={motionEnabled ? '' : undefined}
        data-intro={playIntro ? '' : undefined}
        style={{ ...themeVars, ...style }}
      >
        {children}
      </div>
    </MagicBentoFieldContext.Provider>
  );
}

interface MagicBentoCardProps {
  /** Stable order index used for deterministic entrance stagger inside the field. */
  order: number;
  as?: ElementType;
  className?: string;
  cardClassName?: string;
  radius?: number;
  /** Play a single brief purple perimeter sweep on card reveal (returns to neutral border). */
  borderSweep?: boolean;
  children: ReactNode;
}

let cardUidCounter = 0;

/**
 * Individual MagicBento-styled surface card participating in a parent MagicBentoField.
 */
export function MagicBentoCard({
  order,
  as: Component = 'div',
  className = '',
  cardClassName = '',
  radius,
  borderSweep = false,
  children,
}: MagicBentoCardProps) {
  const field = useContext(MagicBentoFieldContext);
  const idRef = useRef<string | null>(null);
  if (idRef.current === null) {
    idRef.current = `mb-card-${++cardUidCounter}`;
  }

  const cellRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const card = cardRef.current;
    if (!field || !card) return undefined;
    const id = idRef.current!;
    field.registerCard(id, { card, cell: cellRef.current, order });
    return () => {
      field.registerCard(id, null);
    };
  }, [field, order]);

  const showSweep = Boolean(borderSweep && field?.animateIntro);
  const radiusStyle =
    radius !== undefined ? ({ '--mb-radius': `${radius}px` } as CSSProperties) : undefined;
  const sweepStyle = showSweep
    ? ({ '--sweep-delay': `${110 + Math.min(order, 10) * (field?.staggerMs ?? 55)}ms` } as CSSProperties)
    : undefined;

  return (
    <div
      ref={cellRef}
      className={`mb-field__cell ${className}`.trim()}
      data-state={field?.animateIntro ? undefined : 'in'}
      style={radiusStyle}
    >
      <Component
        ref={cardRef}
        className={`magic-bento__card mb-field__card ${
          showSweep ? 'studio-card--sweep ' : ''
        }${cardClassName}`.trim()}
      >
        {showSweep ? (
          <span className="studio-border-sweep" style={sweepStyle} aria-hidden="true" />
        ) : null}
        {field?.enableSpotlight ? <span className="magic-bento__light" aria-hidden="true" /> : null}
        <div className="mb-field__content">{children}</div>
        <span className="magic-bento__rim" aria-hidden="true" />
        {field?.enableBorderGlow ? (
          <span className="magic-bento__border" aria-hidden="true" />
        ) : null}
      </Component>
    </div>
  );
}
