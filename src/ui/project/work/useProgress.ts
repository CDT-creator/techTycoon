import { useEffect, useState } from 'react';
import { calmMotion } from '../../kit/shared';

/** From 0 to 1 in so many milliseconds, once, from the moment it is on the screen. 1 at once where nothing should move. */
export function useProgress(length: number): number {
  const [at, setAt] = useState(() => (length && !calmMotion() ? 0 : 1));
  useEffect(() => {
    if (!length || calmMotion()) return undefined;
    let frame = 0;
    const from = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - from) / length));
      setAt(t);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [length]);
  // A test that is cut short is over at once.
  return length ? at : 1;
}
