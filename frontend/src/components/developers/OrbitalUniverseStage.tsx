import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEVELOPER_PROFILES, TA_MENTOR, type DeveloperProfile } from '../../data/developers';
import { DeveloperOrbMedia } from './DeveloperOrbMedia';

export interface OrbScreenOffset {
  x: number;
  y: number;
}

interface OrbitalUniverseStageProps {
  selectedDeveloperId: string | null;
  reducedMotion: boolean;
  coarsePointer: boolean;
  onSelectDeveloper: (developerId: string, originOffset: OrbScreenOffset) => void;
}

interface OrbRuntimeState {
  angle: number;
  x: number;
  y: number;
  z: number;
  magX: number;
  magY: number;
  scale: number;
  opacity: number;
  haloOpacity: number;
  haloScale: number;
}

interface DustMote {
  id: number;
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  opacity: number;
}

const PROXIMITY_RADIUS_PX = 185;
const MAX_MAGNETIC_PULL_PX = 15;

// Deterministic, subtle cosmic motes (no runtime Math.random drift on hydration/StrictMode)
const AMBIENT_MOTES: readonly DustMote[] = [
  { id: 1, left: '12%', top: '18%', size: 2, delay: '0s', duration: '6.2s', opacity: 0.34 },
  { id: 2, left: '24%', top: '74%', size: 2.5, delay: '1.1s', duration: '7.4s', opacity: 0.26 },
  { id: 3, left: '34%', top: '26%', size: 1.5, delay: '2.3s', duration: '5.8s', opacity: 0.3 },
  { id: 4, left: '44%', top: '82%', size: 2, delay: '0.6s', duration: '6.8s', opacity: 0.24 },
  { id: 5, left: '58%', top: '14%', size: 2.5, delay: '1.8s', duration: '7.1s', opacity: 0.32 },
  { id: 6, left: '68%', top: '78%', size: 2, delay: '3.1s', duration: '6.4s', opacity: 0.28 },
  { id: 7, left: '80%', top: '24%', size: 2, delay: '0.9s', duration: '5.6s', opacity: 0.34 },
  { id: 8, left: '88%', top: '62%', size: 2.5, delay: '2.5s', duration: '7.8s', opacity: 0.25 },
  { id: 9, left: '16%', top: '48%', size: 1.5, delay: '1.5s', duration: '6.1s', opacity: 0.22 },
  { id: 10, left: '74%', top: '44%', size: 1.5, delay: '3.6s', duration: '6.9s', opacity: 0.24 },
  { id: 11, left: '28%', top: '60%', size: 2, delay: '2.0s', duration: '5.9s', opacity: 0.2 },
  { id: 12, left: '62%', top: '30%', size: 1.5, delay: '0.4s', duration: '6.6s', opacity: 0.26 },
  { id: 13, left: '84%', top: '84%', size: 2, delay: '1.9s', duration: '7.2s', opacity: 0.22 },
  { id: 14, left: '10%', top: '82%', size: 2, delay: '2.8s', duration: '6.5s', opacity: 0.24 },
];

const RING_SPECS = [
  { ring: 0, radiusX: 0.56, radiusY: 0.44, tiltDeg: -12.6 },
  { ring: 1, radiusX: 0.86, radiusY: 0.66, tiltDeg: 10.3 },
  { ring: 2, radiusX: 1.15, radiusY: 0.86, tiltDeg: -8.0 },
] as const;

interface TaAnchorMetrics {
  cx: number;
  cy: number;
  orbitRx: number;
  orbitRy: number;
  glideRx: number;
  glideRy: number;
}

function computeTaAnchor(
  width: number,
  height: number,
  baseRadius: number,
  centerOffsetY: number,
  isPortrait: boolean,
): TaAnchorMetrics {
  const outerRx = 1.15 * baseRadius * (isPortrait ? 0.84 : 1);
  const outerRy = 0.86 * baseRadius * (isPortrait ? 1.06 : 1);

  if (isPortrait) {
    const cx = -Math.min(width / 2 - 62, Math.max(78, outerRx * 0.68));
    const cy = Math.max(-height / 2 + 178, centerOffsetY - outerRy - 62);
    return { cx, cy, orbitRx: 44, orbitRy: 38, glideRx: 6, glideRy: 5 };
  }

  const leftSpace = Math.max(0, width / 2 - outerRx);
  const gap = Math.min(155, Math.max(84, leftSpace * 0.46));
  const cx = -Math.min(width / 2 - 84, outerRx + gap);
  return {
    cx,
    cy: centerOffsetY,
    orbitRx: 58,
    orbitRy: 48,
    glideRx: 9,
    glideRy: 7,
  };
}

function computeTaPoint(anchor: TaAnchorMetrics, angle: number): { x: number; y: number } {
  return {
    x: anchor.cx + Math.cos(angle) * anchor.glideRx,
    y: anchor.cy + Math.sin(angle) * anchor.glideRy,
  };
}

function computeOrbitalPoint(
  dev: DeveloperProfile,
  angle: number,
  baseRadius: number,
  isPortrait: boolean,
): { x: number; y: number; z: number } {
  // Slightly tighten horizontal stretch on narrow portrait viewports so outer ring stays inside bounds
  const xAspect = isPortrait ? 0.84 : 1;
  const yAspect = isPortrait ? 1.06 : 1;
  const rawX = Math.cos(angle) * dev.orbit.radiusX * baseRadius * xAspect;
  const rawY = Math.sin(angle) * dev.orbit.radiusY * baseRadius * yAspect;
  const cosT = Math.cos(dev.orbit.tiltRad);
  const sinT = Math.sin(dev.orbit.tiltRad);
  return {
    x: rawX * cosT - rawY * sinT,
    y: rawX * sinT + rawY * cosT,
    z: Math.sin(angle),
  };
}

export function OrbitalUniverseStage({
  selectedDeveloperId,
  reducedMotion,
  coarsePointer,
  onSelectDeveloper,
}: OrbitalUniverseStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const orbNodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const haloNodeRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const taNodeRef = useRef<HTMLDivElement | null>(null);
  const taHaloRef = useRef<HTMLSpanElement | null>(null);
  const taLineRefs = useRef<Record<string, SVGLineElement | null>>({});
  const taGradRefs = useRef<Record<string, SVGLinearGradientElement | null>>({});

  // Mutable animation state kept strictly outside React state to guarantee 60fps zero-re-render frames
  const runtimeRef = useRef<Record<string, OrbRuntimeState>>({});
  const taRuntimeRef = useRef({
    angle: 0.45,
    x: -380,
    y: 22,
    magX: 0,
    magY: 0,
    scale: 1,
    opacity: 1,
    haloOpacity: 0.46,
    haloScale: 1,
  });
  const stageMetricsRef = useRef({
    width: 960,
    height: 640,
    baseRadius: 215,
    centerOffsetY: 22,
    isPortrait: false,
  });
  const pointerRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const hoveredIdRef = useRef<string | null>(null);
  const focusedIdRef = useRef<string | null>(null);
  const dockHighlightIdRef = useRef<string | null>(null);
  const taHoveredRef = useRef(false);
  const taFocusedRef = useRef(false);
  const timeScaleRef = useRef(1);
  const activeTargetRef = useRef<{ id: string | null; direct: boolean }>({
    id: null,
    direct: false,
  });

  // Discrete React state — updates ONLY when the targeted/hovered developer ID changes
  const [stageSize, setStageSize] = useState({
    width: 960,
    height: 640,
    baseRadius: 215,
    centerOffsetY: 22,
    isPortrait: false,
  });
  const [activeTarget, setActiveTarget] = useState<{ id: string | null; direct: boolean }>({
    id: null,
    direct: false,
  });
  const [taActive, setTaActive] = useState(false);

  const isProfileOpen = selectedDeveloperId !== null;

  // Initialize deterministic orbital state once per developer
  useMemo(() => {
    for (const dev of DEVELOPER_PROFILES) {
      if (!runtimeRef.current[dev.id]) {
        const pt = computeOrbitalPoint(dev, dev.orbit.initialAngleRad, 215, false);
        runtimeRef.current[dev.id] = {
          angle: dev.orbit.initialAngleRad,
          x: pt.x,
          y: pt.y,
          z: pt.z,
          magX: 0,
          magY: 0,
          scale: 1,
          opacity: 1,
          haloOpacity: 0.45,
          haloScale: 1,
        };
      }
    }
  }, []);

  const syncTaConnectionLine = useCallback(
    (
      devId: string,
      taSvgX: number,
      taSvgY: number,
      devSvgX: number,
      devSvgY: number,
      opacity: number,
    ) => {
      const line = taLineRefs.current[devId];
      if (line) {
        line.setAttribute('x1', taSvgX.toFixed(1));
        line.setAttribute('y1', taSvgY.toFixed(1));
        line.setAttribute('x2', devSvgX.toFixed(1));
        line.setAttribute('y2', devSvgY.toFixed(1));
        line.style.opacity = opacity.toFixed(3);
      }
      const grad = taGradRefs.current[devId];
      if (grad) {
        grad.setAttribute('x1', taSvgX.toFixed(1));
        grad.setAttribute('y1', taSvgY.toFixed(1));
        grad.setAttribute('x2', devSvgX.toFixed(1));
        grad.setAttribute('y2', devSvgY.toFixed(1));
      }
    },
    [],
  );

  // Apply computed transforms directly to DOM nodes (composite-only transform & opacity)
  const applyStaticPositions = useCallback(
    (
      width: number,
      height: number,
      baseRadius: number,
      centerOffsetY: number,
      isPortrait: boolean,
      highlightId: string | null,
      isTaHighlighted: boolean,
      isDimmedMode: boolean,
    ) => {
      const taAnchor = computeTaAnchor(width, height, baseRadius, centerOffsetY, isPortrait);
      const taPt = computeTaPoint(taAnchor, taRuntimeRef.current.angle);
      const taSt = taRuntimeRef.current;
      taSt.x = taPt.x;
      taSt.y = taPt.y;

      const taEl = taNodeRef.current;
      if (taEl) {
        const taScale = isDimmedMode ? 0.8 : isTaHighlighted ? 1.12 : 1;
        const taOpacity = isDimmedMode ? (selectedDeveloperId === TA_MENTOR.id ? 0 : 0.18) : 1;
        taEl.style.transform = `translate3d(${taSt.x.toFixed(2)}px, ${taSt.y.toFixed(2)}px, 0) scale(${taScale.toFixed(3)})`;
        taEl.style.opacity = taOpacity.toFixed(3);
        taEl.style.zIndex = isTaHighlighted ? '26' : '18';
      }
      if (taHaloRef.current) {
        taHaloRef.current.style.opacity = (isTaHighlighted ? 0.92 : 0.46).toFixed(3);
        taHaloRef.current.style.transform = `scale(${(isTaHighlighted ? 1.24 : 1).toFixed(3)})`;
      }

      const taSvgX = width / 2 + taSt.x;
      const taSvgY = height / 2 + taSt.y;

      for (const dev of DEVELOPER_PROFILES) {
        const state = runtimeRef.current[dev.id];
        if (!state) continue;
        const pt = computeOrbitalPoint(dev, state.angle, baseRadius, isPortrait);
        state.x = pt.x;
        state.y = pt.y + centerOffsetY;
        state.z = pt.z;

        const el = orbNodeRefs.current[dev.id];
        const halo = haloNodeRefs.current[dev.id];
        if (!el) continue;

        const depthScale = 0.9 + (pt.z + 1) * 0.08;
        const isHighlighted = highlightId === dev.id;
        const isOtherHighlighted = highlightId !== null && !isHighlighted;

        let targetScale = depthScale;
        let targetOpacity = 0.82 + (pt.z + 1) * 0.09;
        let tx = state.x;
        let ty = state.y;

        if (isDimmedMode) {
          const pushFactor = 1.24;
          tx = pt.x * pushFactor;
          ty = pt.y * pushFactor + centerOffsetY;
          targetScale = 0.72;
          targetOpacity = dev.id === selectedDeveloperId ? 0 : 0.16;
        } else if (isHighlighted) {
          targetScale = Math.max(depthScale, 1.04) * 1.14;
          targetOpacity = 1;
        } else if (isOtherHighlighted) {
          targetScale = depthScale * 0.94;
          targetOpacity = 0.4;
        }

        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${targetScale.toFixed(3)})`;
        el.style.opacity = targetOpacity.toFixed(3);
        el.style.zIndex = isHighlighted ? '25' : String(Math.round(10 + (pt.z + 1) * 5));

        if (halo) {
          halo.style.opacity = (isHighlighted ? 0.95 : 0.42).toFixed(3);
          halo.style.transform = `scale(${(isHighlighted ? 1.28 : 1).toFixed(3)})`;
        }

        const lineOpacity = isDimmedMode
          ? 0.16
          : isTaHighlighted
            ? 0.95
            : isHighlighted
              ? 1
              : isOtherHighlighted
                ? 0.22
                : 0.68;
        syncTaConnectionLine(
          dev.id,
          taSvgX,
          taSvgY,
          width / 2 + tx,
          height / 2 + ty,
          lineOpacity,
        );
      }
    },
    [selectedDeveloperId, syncTaConnectionLine],
  );

  // Measure orbital stage container responsively with safe top/bottom clearance
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return undefined;

    const updateMetrics = () => {
      const rect = stageEl.getBoundingClientRect();
      const width = Math.max(320, rect.width);
      const height = Math.max(420, rect.height);
      const isPortrait = width < 680;

      // Reserve vertical bands for top header (~155px) and bottom quick dock (~84px)
      const topSafe = isPortrait ? 148 : 158;
      const bottomSafe = isPortrait ? 86 : 92;
      const usableHalfH = Math.max(96, (height - topSafe - bottomSafe) / 2);
      const centerOffsetY = Math.round((topSafe - bottomSafe) / 2);

      const leftReserve = !isPortrait && width < 1080 ? 130 : 0;
      const maxFromH = Math.max(96, (usableHalfH - 34) / (isPortrait ? 0.92 : 0.88));
      const maxFromW = isPortrait
        ? Math.max(100, (width - 88) / 2 / (1.15 * 0.84))
        : Math.max(115, (width - 140 - leftReserve) / 2 / 1.15);

      const baseRadius = Math.min(maxFromW, maxFromH, isPortrait ? 162 : 232);

      stageMetricsRef.current = { width, height, baseRadius, centerOffsetY, isPortrait };
      setStageSize({ width, height, baseRadius, centerOffsetY, isPortrait });

      applyStaticPositions(
        width,
        height,
        baseRadius,
        centerOffsetY,
        isPortrait,
        hoveredIdRef.current ?? focusedIdRef.current ?? dockHighlightIdRef.current,
        taHoveredRef.current || taFocusedRef.current,
        isProfileOpen,
      );
    };

    updateMetrics();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateMetrics);
      observer.observe(stageEl);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateMetrics);
    return () => window.removeEventListener('resize', updateMetrics);
  }, [reducedMotion, isProfileOpen, applyStaticPositions]);

  // Pointer awareness listeners (desktop fine pointer only)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || coarsePointer || isProfileOpen) {
      pointerRef.current.active = false;
      return undefined;
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = stageEl.getBoundingClientRect();
      pointerRef.current.active = true;
      pointerRef.current.x = event.clientX - (rect.left + rect.width / 2);
      pointerRef.current.y = event.clientY - (rect.top + rect.height / 2);
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
      hoveredIdRef.current = null;
    };

    stageEl.addEventListener('pointermove', onPointerMove, { passive: true });
    stageEl.addEventListener('pointerleave', onPointerLeave);
    return () => {
      stageEl.removeEventListener('pointermove', onPointerMove);
      stageEl.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [coarsePointer, isProfileOpen]);

  // When reducedMotion or profile view is active, settle static/background constellation without running continuous rAF
  useEffect(() => {
    if (!reducedMotion && !isProfileOpen) return undefined;
    const { width, height, baseRadius, centerOffsetY, isPortrait } = stageMetricsRef.current;
    applyStaticPositions(
      width,
      height,
      baseRadius,
      centerOffsetY,
      isPortrait,
      activeTarget.id,
      taActive,
      isProfileOpen,
    );
    return undefined;
  }, [reducedMotion, isProfileOpen, activeTarget.id, taActive, applyStaticPositions]);

  // Continuous 60fps orbital physics + magnetic proximity damping loop
  useEffect(() => {
    if (reducedMotion || isProfileOpen) return undefined;

    let rafId = 0;
    let lastTime = performance.now();
    let isPaused = typeof document !== 'undefined' && document.hidden;

    const handleVisibilityChange = () => {
      isPaused = document.hidden;
      if (!isPaused) {
        lastTime = performance.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (isPaused) return;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;

      const { width, height, baseRadius, centerOffsetY, isPortrait } = stageMetricsRef.current;
      const pointer = pointerRef.current;
      const directId = hoveredIdRef.current ?? focusedIdRef.current ?? dockHighlightIdRef.current;
      const taDirect = taHoveredRef.current || taFocusedRef.current;

      // 1. Determine closest orb to pointer for magnetic proximity
      let closestId: string | null = directId;
      let closestDist = directId ? 0 : Infinity;
      let taTargeted = taDirect;

      if (!directId && !taDirect && pointer.active && !coarsePointer) {
        const taDist = Math.hypot(
          pointer.x - taRuntimeRef.current.x,
          pointer.y - taRuntimeRef.current.y,
        );
        if (taDist < PROXIMITY_RADIUS_PX * 0.82) {
          closestDist = taDist;
          taTargeted = true;
        }
        for (const dev of DEVELOPER_PROFILES) {
          const st = runtimeRef.current[dev.id];
          if (!st) continue;
          const dx = pointer.x - st.x;
          const dy = pointer.y - st.y;
          const dist = Math.hypot(dx, dy);
          if (dist < PROXIMITY_RADIUS_PX && dist < closestDist) {
            closestDist = dist;
            closestId = dev.id;
            taTargeted = false;
          }
        }
      }

      // Compute proximity intensity (0 = idle, 1 = right over orb)
      let proximityStrength = 0;
      if (directId || taDirect) {
        proximityStrength = 1;
      } else if ((closestId !== null || taTargeted) && closestDist < PROXIMITY_RADIUS_PX) {
        const linear = Math.max(0, Math.min(1, 1 - closestDist / PROXIMITY_RADIUS_PX));
        // Smoothstep curve for organic magnetic feel
        proximityStrength = linear * linear * (3 - 2 * linear);
      }

      // Update discrete React target state only when ID or direct-hover status changes
      const isDirectHover = Boolean(
        hoveredIdRef.current || focusedIdRef.current || dockHighlightIdRef.current,
      );
      if (
        activeTargetRef.current.id !== closestId ||
        activeTargetRef.current.direct !== isDirectHover
      ) {
        activeTargetRef.current = { id: closestId, direct: isDirectHover };
        setActiveTarget({ id: closestId, direct: isDirectHover });
      }
      setTaActive((prev) => (prev === taTargeted ? prev : taTargeted));

      // 2. Smoothly damp global orbital speed (never abruptly freezing)
      const targetTimeScale = isDirectHover || taDirect
        ? taDirect
          ? 0.32
          : 0.035
        : closestId !== null
          ? 1 - proximityStrength * 0.84
          : taTargeted
            ? 1 - proximityStrength * 0.45
            : 1;
      const speedLerp = 1 - Math.exp(-dt * 6.5);
      timeScaleRef.current += (targetTimeScale - timeScaleRef.current) * speedLerp;

      const orbLerp = 1 - Math.exp(-dt * 10);

      // 2b. Advance AbdulRahman's left mentor orbit & position
      const taAnchor = computeTaAnchor(width, height, baseRadius, centerOffsetY, isPortrait);
      const taSt = taRuntimeRef.current;
      taSt.angle += 0.22 * timeScaleRef.current * dt;
      const taPt = computeTaPoint(taAnchor, taSt.angle);
      taSt.x = taPt.x;
      taSt.y = taPt.y;

      let taTargetMagX = 0;
      let taTargetMagY = 0;
      if (taTargeted && pointer.active && !coarsePointer) {
        const taPullStrength = taDirect ? 0.12 : 0.1 * proximityStrength;
        const rawPullX = (pointer.x - taSt.x) * taPullStrength;
        const rawPullY = (pointer.y - taSt.y) * taPullStrength;
        const pullMag = Math.hypot(rawPullX, rawPullY);
        if (pullMag > MAX_MAGNETIC_PULL_PX * 0.75) {
          const clampScale = (MAX_MAGNETIC_PULL_PX * 0.75) / pullMag;
          taTargetMagX = rawPullX * clampScale;
          taTargetMagY = rawPullY * clampScale;
        } else {
          taTargetMagX = rawPullX;
          taTargetMagY = rawPullY;
        }
      }

      const taTargetScale = taTargeted ? (taDirect ? 1.14 : 1.08) : 1;
      const taTargetHaloOpacity = taTargeted ? 0.94 : 0.46;
      const taTargetHaloScale = taTargeted ? 1.24 : 1;
      taSt.magX += (taTargetMagX - taSt.magX) * orbLerp;
      taSt.magY += (taTargetMagY - taSt.magY) * orbLerp;
      taSt.scale += (taTargetScale - taSt.scale) * orbLerp;
      taSt.haloOpacity += (taTargetHaloOpacity - taSt.haloOpacity) * orbLerp;
      taSt.haloScale += (taTargetHaloScale - taSt.haloScale) * orbLerp;

      const taFinalX = taSt.x + taSt.magX;
      const taFinalY = taSt.y + taSt.magY;
      if (taNodeRef.current) {
        taNodeRef.current.style.transform = `translate3d(${taFinalX.toFixed(2)}px, ${taFinalY.toFixed(2)}px, 0) scale(${taSt.scale.toFixed(3)})`;
        taNodeRef.current.style.opacity = '1';
        taNodeRef.current.style.zIndex = taTargeted ? '26' : '18';
      }
      if (taHaloRef.current) {
        taHaloRef.current.style.opacity = taSt.haloOpacity.toFixed(3);
        taHaloRef.current.style.transform = `scale(${taSt.haloScale.toFixed(3)})`;
      }

      const taSvgX = width / 2 + taFinalX;
      const taSvgY = height / 2 + taFinalY;

      // 3. Advance orbits and apply magnetic interpolation directly to DOM refs
      for (const dev of DEVELOPER_PROFILES) {
        const st = runtimeRef.current[dev.id];
        if (!st) continue;

        st.angle += dev.orbit.speedRad * timeScaleRef.current * dt;
        const pt = computeOrbitalPoint(dev, st.angle, baseRadius, isPortrait);
        st.x = pt.x;
        st.y = pt.y + centerOffsetY;
        st.z = pt.z;

        const isTargeted = closestId === dev.id;
        const isOtherTargeted = closestId !== null && !isTargeted;

        // Magnetic pull toward cursor only for the targeted orb (fine pointer only)
        let targetMagX = 0;
        let targetMagY = 0;
        if (isTargeted && pointer.active && !coarsePointer && !dockHighlightIdRef.current) {
          const pullStrength = isDirectHover ? 0.14 : 0.12 * proximityStrength;
          const rawPullX = (pointer.x - st.x) * pullStrength;
          const rawPullY = (pointer.y - st.y) * pullStrength;
          const pullMag = Math.hypot(rawPullX, rawPullY);
          if (pullMag > MAX_MAGNETIC_PULL_PX) {
            const clampScale = MAX_MAGNETIC_PULL_PX / pullMag;
            targetMagX = rawPullX * clampScale;
            targetMagY = rawPullY * clampScale;
          } else {
            targetMagX = rawPullX;
            targetMagY = rawPullY;
          }
        }

        const depthScale = 0.88 + (pt.z + 1) * 0.095;
        const depthOpacity = 0.78 + (pt.z + 1) * 0.11;

        let targetScale = depthScale;
        let targetOpacity = depthOpacity;
        let targetHaloOpacity = 0.36 + (pt.z + 1) * 0.08;
        let targetHaloScale = 0.96 + (pt.z + 1) * 0.04;

        if (isTargeted) {
          const boost = isDirectHover ? 0.22 : 0.15 * proximityStrength;
          targetScale = Math.max(depthScale, 1.02) + boost;
          targetOpacity = 1;
          targetHaloOpacity = isDirectHover ? 1 : 0.55 + proximityStrength * 0.42;
          targetHaloScale = isDirectHover ? 1.34 : 1.08 + proximityStrength * 0.22;
        } else if (isOtherTargeted) {
          const dimAmount = isDirectHover ? 1 : proximityStrength;
          targetScale = depthScale * (1 - 0.07 * dimAmount);
          targetOpacity = depthOpacity * (1 - 0.54 * dimAmount);
          targetHaloOpacity = 0.2 * (1 - 0.5 * dimAmount);
          targetHaloScale = 0.9;
        }

        st.magX += (targetMagX - st.magX) * orbLerp;
        st.magY += (targetMagY - st.magY) * orbLerp;
        st.scale += (targetScale - st.scale) * orbLerp;
        st.opacity += (targetOpacity - st.opacity) * orbLerp;
        st.haloOpacity += (targetHaloOpacity - st.haloOpacity) * orbLerp;
        st.haloScale += (targetHaloScale - st.haloScale) * orbLerp;

        const finalX = st.x + st.magX;
        const finalY = st.y + st.magY;
        const el = orbNodeRefs.current[dev.id];
        if (el) {
          el.style.transform = `translate3d(${finalX.toFixed(2)}px, ${finalY.toFixed(2)}px, 0) scale(${st.scale.toFixed(3)})`;
          el.style.opacity = st.opacity.toFixed(3);
          el.style.zIndex = isTargeted ? '25' : String(Math.round(10 + (pt.z + 1) * 5));
        }

        const haloEl = haloNodeRefs.current[dev.id];
        if (haloEl) {
          haloEl.style.opacity = st.haloOpacity.toFixed(3);
          haloEl.style.transform = `scale(${st.haloScale.toFixed(3)})`;
        }

        const lineOpacity = taTargeted
          ? 0.96
          : isTargeted
            ? 0.96
            : isOtherTargeted
              ? 0.22
              : 0.68;
        syncTaConnectionLine(
          dev.id,
          taSvgX,
          taSvgY,
          width / 2 + finalX,
          height / 2 + finalY,
          lineOpacity,
        );
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [reducedMotion, coarsePointer, isProfileOpen, syncTaConnectionLine]);

  const handleSelect = useCallback(
    (devId: string) => {
      const st = runtimeRef.current[devId];
      const offset: OrbScreenOffset = st
        ? { x: st.x + st.magX, y: st.y + st.magY }
        : { x: 0, y: 0 };
      hoveredIdRef.current = null;
      focusedIdRef.current = null;
      dockHighlightIdRef.current = null;
      taHoveredRef.current = false;
      taFocusedRef.current = false;
      setTaActive(false);
      setActiveTarget({ id: null, direct: false });
      onSelectDeveloper(devId, offset);
    },
    [onSelectDeveloper],
  );

  const handleSelectTa = useCallback(() => {
    const st = taRuntimeRef.current;
    const offset: OrbScreenOffset = { x: st.x + st.magX, y: st.y + st.magY };
    taHoveredRef.current = false;
    taFocusedRef.current = false;
    hoveredIdRef.current = null;
    focusedIdRef.current = null;
    dockHighlightIdRef.current = null;
    setTaActive(false);
    setActiveTarget({ id: null, direct: false });
    onSelectDeveloper(TA_MENTOR.id, offset);
  }, [onSelectDeveloper]);

  const svgWidth = stageSize.width;
  const svgHeight = stageSize.height;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2 + stageSize.centerOffsetY;
  const xAspect = stageSize.isPortrait ? 0.84 : 1;
  const yAspect = stageSize.isPortrait ? 1.06 : 1;
  const taAnchor = computeTaAnchor(
    svgWidth,
    svgHeight,
    stageSize.baseRadius,
    stageSize.centerOffsetY,
    stageSize.isPortrait,
  );
  const taCenterSvgX = centerX + taAnchor.cx;
  const taCenterSvgY = svgHeight / 2 + taAnchor.cy;

  return (
    <div
      ref={stageRef}
      className={`orbit-stage${isProfileOpen ? ' orbit-stage--background' : ''}${reducedMotion ? ' orbit-stage--reduced' : ''}`}
      aria-hidden={isProfileOpen}
    >
      {/* Subtle atmospheric starfield motes */}
      <div className="orbit-stage__motes" aria-hidden="true">
        {AMBIENT_MOTES.map((mote) => (
          <span
            key={mote.id}
            className="orbit-stage__mote"
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              animationDelay: mote.delay,
              animationDuration: mote.duration,
              opacity: mote.opacity,
            }}
          />
        ))}
      </div>

      {/* Concentric tilted orbital paths + TA connection lines */}
      <svg
        className="orbit-stage__tracks"
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="universe-core-ambient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(var(--accent-purple-rgb), 0.16)" />
            <stop offset="55%" stopColor="rgba(var(--accent-purple-rgb), 0.04)" />
            <stop offset="100%" stopColor="rgba(var(--accent-purple-rgb), 0)" />
          </radialGradient>
          <radialGradient id="ta-core-ambient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={`rgba(${TA_MENTOR.orbit.glowHue}, 0.18)`} />
            <stop offset="55%" stopColor={`rgba(${TA_MENTOR.orbit.glowHue}, 0.05)`} />
            <stop offset="100%" stopColor={`rgba(${TA_MENTOR.orbit.glowHue}, 0)`} />
          </radialGradient>
          {DEVELOPER_PROFILES.map((dev) => (
            <linearGradient
              key={dev.id}
              id={`ta-link-grad-${dev.id}`}
              ref={(el) => {
                taGradRefs.current[dev.id] = el;
              }}
              gradientUnits="userSpaceOnUse"
              x1={taCenterSvgX}
              y1={taCenterSvgY}
              x2={centerX}
              y2={centerY}
            >
              <stop offset="0%" className="ta-link-stop ta-link-stop--start" />
              <stop offset="36%" className="ta-link-stop ta-link-stop--mid" />
              <stop offset="74%" className="ta-link-stop ta-link-stop--fade" />
              <stop offset="100%" className="ta-link-stop ta-link-stop--end" />
            </linearGradient>
          ))}
        </defs>

        <circle
          cx={centerX}
          cy={centerY}
          r={Math.max(120, stageSize.baseRadius * 1.1)}
          fill="url(#universe-core-ambient)"
        />

        <circle
          cx={taCenterSvgX}
          cy={taCenterSvgY}
          r={Math.max(82, taAnchor.orbitRx * 1.6)}
          fill="url(#ta-core-ambient)"
        />

        {RING_SPECS.map((spec) => {
          const rx = spec.radiusX * stageSize.baseRadius * xAspect;
          const ry = spec.radiusY * stageSize.baseRadius * yAspect;
          return (
            <ellipse
              key={spec.ring}
              className={`orbit-stage__track orbit-stage__track--r${spec.ring}`}
              cx={centerX}
              cy={centerY}
              rx={rx}
              ry={ry}
              transform={`rotate(${spec.tiltDeg} ${centerX} ${centerY})`}
            />
          );
        })}

        {/* Dedicated left orbit for TA AbdulRahman */}
        <ellipse
          className="orbit-stage__track orbit-stage__track--ta"
          cx={taCenterSvgX}
          cy={taCenterSvgY}
          rx={taAnchor.orbitRx}
          ry={taAnchor.orbitRy}
          transform={`rotate(-12 ${taCenterSvgX} ${taCenterSvgY})`}
        />
        <ellipse
          className="orbit-stage__track orbit-stage__track--ta-outer"
          cx={taCenterSvgX}
          cy={taCenterSvgY}
          rx={taAnchor.orbitRx + 15}
          ry={taAnchor.orbitRy + 12}
          transform={`rotate(8 ${taCenterSvgX} ${taCenterSvgY})`}
        />

        {/* Light-fade connection lines from TA AbdulRahman to each developer orb */}
        {DEVELOPER_PROFILES.map((dev) => (
          <line
            key={`ta-link-${dev.id}`}
            ref={(el) => {
              taLineRefs.current[dev.id] = el;
            }}
            className="ta-connection-line"
            x1={taCenterSvgX}
            y1={taCenterSvgY}
            x2={centerX}
            y2={centerY}
            stroke={`url(#ta-link-grad-${dev.id})`}
          />
        ))}
      </svg>

      {/* Shared central gravity core */}
      <div
        className="orbit-core"
        style={{ transform: `translate(-50%, calc(-50% + ${stageSize.centerOffsetY}px))` }}
        aria-hidden="true"
      >
        <span className="orbit-core__glow" />
        <span className="orbit-core__ring orbit-core__ring--outer" />
        <span className="orbit-core__ring orbit-core__ring--inner" />
        <span className="orbit-core__nucleus" />
      </div>

      {/* 6 Orbiting Liquid-Glass Developer Spheres */}
      <div className="orbit-stage__orbs">
        {DEVELOPER_PROFILES.map((dev) => {
          const isTargeted = activeTarget.id === dev.id;
          const isDirect = isTargeted && activeTarget.direct;
          return (
            <div
              key={dev.id}
              ref={(el) => {
                orbNodeRefs.current[dev.id] = el;
              }}
              className={`dev-orb-anchor${isTargeted ? ' dev-orb-anchor--targeted' : ''}${isDirect ? ' dev-orb-anchor--hovered' : ''}`}
            >
              <button
                type="button"
                className="dev-orb"
                style={
                  {
                    '--dev-glow-rgb': dev.orbit.glowHue,
                    '--dev-rim-tint': dev.orbit.rimTint,
                  } as React.CSSProperties
                }
                tabIndex={isProfileOpen ? -1 : 0}
                aria-label={`${dev.fullName} — ${dev.role}. Explore developer profile.`}
                onClick={() => handleSelect(dev.id)}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'touch') return;
                  hoveredIdRef.current = dev.id;
                  if (reducedMotion) {
                    setActiveTarget({ id: dev.id, direct: true });
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'touch') return;
                  if (hoveredIdRef.current === dev.id) {
                    hoveredIdRef.current = null;
                  }
                  if (reducedMotion) {
                    setActiveTarget({ id: focusedIdRef.current, direct: Boolean(focusedIdRef.current) });
                  }
                }}
                onFocus={() => {
                  focusedIdRef.current = dev.id;
                  setActiveTarget({ id: dev.id, direct: true });
                }}
                onBlur={() => {
                  if (focusedIdRef.current === dev.id) {
                    focusedIdRef.current = null;
                  }
                  if (reducedMotion) {
                    setActiveTarget({ id: hoveredIdRef.current, direct: Boolean(hoveredIdRef.current) });
                  }
                }}
              >
                <span
                  ref={(el) => {
                    haloNodeRefs.current[dev.id] = el;
                  }}
                  className="dev-orb__halo"
                  aria-hidden="true"
                />
                <span className="dev-orb__orbit-ring" aria-hidden="true">
                  <span className="dev-orb__spark" />
                </span>
                <span
                  className={`dev-orb__sphere${dev.photoUrl ? ' dev-orb__sphere--photo' : ''}`}
                  aria-hidden="true"
                >
                  <DeveloperOrbMedia
                    photoUrl={dev.photoUrl}
                    initial={dev.initial}
                    alt={dev.fullName}
                    imgClassName="dev-orb__photo"
                    initialClassName="dev-orb__initial"
                  />
                  <span className="dev-orb__specular" />
                  <span className="dev-orb__inner-glow" />
                </span>
              </button>

              {/* Smoothly revealed developer name + hover hint */}
              <div
                className={`dev-orb__callout${isTargeted ? ' dev-orb__callout--visible' : ''}${isDirect ? ' dev-orb__callout--direct' : ''}`}
                aria-hidden="true"
              >
                <span className="dev-orb__name">{dev.shortName}</span>
                <span className="dev-orb__model mono">{dev.modelName}</span>
                <span className="dev-orb__hint">Explore Developer</span>
              </div>
            </div>
          );
        })}

        {/* TA AbdulRahman Mentor Orbit on the Left */}
        <div
          ref={taNodeRef}
          className={`dev-orb-anchor ta-orb-anchor${taActive ? ' dev-orb-anchor--targeted' : ''}`}
        >
          <button
            type="button"
            className="dev-orb ta-orb"
            style={
              {
                '--dev-glow-rgb': TA_MENTOR.orbit.glowHue,
                '--dev-rim-tint': TA_MENTOR.orbit.rimTint,
              } as React.CSSProperties
            }
            tabIndex={isProfileOpen ? -1 : 0}
            aria-label={`${TA_MENTOR.fullName} — ${TA_MENTOR.role}. Explore info page.`}
            onClick={handleSelectTa}
            onPointerEnter={(e) => {
              if (e.pointerType === 'touch') return;
              taHoveredRef.current = true;
              if (reducedMotion) setTaActive(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'touch') return;
              taHoveredRef.current = false;
              if (reducedMotion) {
                setTaActive(taFocusedRef.current);
              }
            }}
            onFocus={() => {
              taFocusedRef.current = true;
              setTaActive(true);
            }}
            onBlur={() => {
              taFocusedRef.current = false;
              if (reducedMotion) {
                setTaActive(taHoveredRef.current);
              }
            }}
          >
            <span
              ref={taHaloRef}
              className="dev-orb__halo ta-orb__halo"
              aria-hidden="true"
            />
            <span className="dev-orb__orbit-ring ta-orb__orbit-ring" aria-hidden="true">
              <span className="dev-orb__spark" />
            </span>
            <span className="dev-orb__sphere dev-orb__sphere--photo" aria-hidden="true">
              <DeveloperOrbMedia
                photoUrl={TA_MENTOR.photoUrl}
                initial={TA_MENTOR.initial}
                alt={TA_MENTOR.fullName}
                imgClassName="dev-orb__photo"
                initialClassName="dev-orb__initial"
              />
              <span className="dev-orb__specular" />
              <span className="dev-orb__inner-glow" />
            </span>
          </button>

          <div
            className={`ta-orb__badge${taActive ? ' ta-orb__badge--active' : ''}`}
            aria-hidden="true"
          >
            <span className="ta-orb__name">{TA_MENTOR.shortName}</span>
            <span className="ta-orb__role mono">
              {taActive ? 'Explore Info Page' : 'Teaching Assistant'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom quick-access constellation bar (especially helpful on touch/mobile & keyboard) */}
      {!isProfileOpen ? (
        <nav className="universe-dock" aria-label="Select a developer">
          {DEVELOPER_PROFILES.map((dev) => {
            const isActive = activeTarget.id === dev.id;
            return (
              <button
                key={dev.id}
                type="button"
                className={`universe-dock__pill${isActive ? ' universe-dock__pill--active' : ''}`}
                onClick={() => handleSelect(dev.id)}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'touch') return;
                  dockHighlightIdRef.current = dev.id;
                  if (reducedMotion) {
                    setActiveTarget({ id: dev.id, direct: true });
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'touch') return;
                  if (dockHighlightIdRef.current === dev.id) {
                    dockHighlightIdRef.current = null;
                  }
                  if (reducedMotion) {
                    setActiveTarget({ id: null, direct: false });
                  }
                }}
                onFocus={() => {
                  dockHighlightIdRef.current = dev.id;
                  setActiveTarget({ id: dev.id, direct: true });
                }}
                onBlur={() => {
                  if (dockHighlightIdRef.current === dev.id) {
                    dockHighlightIdRef.current = null;
                  }
                  if (reducedMotion) {
                    setActiveTarget({ id: null, direct: false });
                  }
                }}
              >
                <span className="universe-dock__initial" aria-hidden="true">
                  <DeveloperOrbMedia
                    photoUrl={dev.photoUrl}
                    initial={dev.initial}
                    alt=""
                    imgClassName="universe-dock__photo"
                    initialClassName="universe-dock__initial-char"
                  />
                </span>
                <span className="universe-dock__name">{dev.shortName}</span>
              </button>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
