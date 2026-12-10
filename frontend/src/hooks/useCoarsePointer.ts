import { useEffect, useState } from 'react';

const COARSE_QUERY = '(pointer: coarse), (hover: none)';

function readCoarsePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia(COARSE_QUERY).matches;
}

/**
 * Reactive media-query hook detecting touch / coarse-pointer environments
 * so cursor-tracking spotlight effects stay cleanly disabled on touch devices.
 */
export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState<boolean>(readCoarsePointer);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return undefined;
    }

    const mq = window.matchMedia(COARSE_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setCoarse(event.matches);
    };

    setCoarse(mq.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }

    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return coarse;
}
