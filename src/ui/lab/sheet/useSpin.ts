import { useCallback } from 'react';
import { useStudio } from '../../../app/studio';
import { calmMotion } from '../../kit/shared';

const SECONDS = 1.9;
/** Starts and stops softly. */
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** Turns the phone on its stand once, all the way round. */
export function useSpin() {
  const { studio } = useStudio();
  return useCallback(() => {
    if (!studio || calmMotion()) return;
    const began = performance.now();
    const turn = (now: number) => {
      const t = (now - began) / 1000 / SECONDS;
      studio.stage.rotation.y = t < 1 ? ease(Math.max(0, t)) * Math.PI * 2 : 0;
      studio.invalidate();
      if (t < 1) requestAnimationFrame(turn);
    };
    requestAnimationFrame(turn);
  }, [studio]);
}
