import { useEffect, useLayoutEffect, useRef } from 'react';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface AnimatedNumberProps {
  value: number;
  format: (value: number) => string;
  animate?: boolean;
  /** Optional lifecycle key; changing this cleanly replays the count-up even if the numeric value matches. */
  animationKey?: string | number;
  from?: number;
  durationMs?: number;
  delayMs?: number;
  className?: string;
}

/**
 * Smooth, zero-re-render-per-frame numeric reveal.
 * Manages `textContent` imperatively via ref so parent re-renders (e.g. theme
 * toggles, Copy button state, or sidebar toggles) never reset or replay a
 * settled number, while switching runs (`animationKey`) cleanly triggers a fresh reveal.
 */
export function AnimatedNumber({
  value,
  format,
  animate = true,
  animationKey,
  from = 0,
  durationMs = 640,
  delayMs = 120,
  className,
}: AnimatedNumberProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const formatRef = useRef(format);
  formatRef.current = format;

  const settledSignatureRef = useRef<string | null>(null);
  const finalText = format(value);
  const signature = `${animationKey ?? ''}::${value}`;

  useIsomorphicLayoutEffect(() => {
    const node = spanRef.current;
    if (!node) return undefined;

    const alreadySettled = settledSignatureRef.current === signature;

    if (!animate || !Number.isFinite(value) || durationMs <= 0 || alreadySettled) {
      node.textContent = formatRef.current(value);
      settledSignatureRef.current = signature;
      return undefined;
    }

    let rafId = 0;
    let timerId = 0;
    const startVal = Number.isFinite(from) ? from : 0;
    const delta = value - startVal;

    node.textContent = formatRef.current(startVal);

    const startAnimation = () => {
      const startedAt = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startedAt;
        const progress = Math.min(1, elapsed / durationMs);
        // Strong cubic ease-out: responsive start, calm settle
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = progress >= 1 ? value : startVal + delta * eased;
        node.textContent = formatRef.current(current);

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          settledSignatureRef.current = signature;
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    if (delayMs > 0) {
      timerId = window.setTimeout(startAnimation, delayMs);
    } else {
      startAnimation();
    }

    return () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
      node.textContent = formatRef.current(value);
    };
  }, [value, animate, signature, from, durationMs, delayMs]);

  return <span ref={spanRef} className={className} aria-label={finalText} />;
}
