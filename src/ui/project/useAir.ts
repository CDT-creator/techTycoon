import { type RefObject, useEffect, useRef } from 'react';
import { useStudio } from '../../app/studio';
import { boxOf, useAppSize } from '../../app/turn';
import type { Padding } from '../../three/studio';
import { calmMotion } from '../kit/shared';

const GLIDE = 340;

/**
 * Keeps the phone in the free part of the stage, wherever the columns beside it end. When `shape` changes they have
 * moved, and the phone glides to its new place.
 */
export function useAir(root: RefObject<HTMLDivElement | null>, shape: string) {
  const { studio } = useStudio();
  const { width, height } = useAppSize();
  const now = useRef<Padding | null>(null);
  // Not a layout effect: the screen before this one gives the stage back in an effect, and would have the last word.
  useEffect(() => {
    if (!studio) return undefined;
    const all = boxOf(root.current!);
    const air = boxOf(root.current!.querySelector('.stop-air')!);
    const goal: Padding = {
      top: air.top - all.top,
      bottom: all.bottom - air.bottom,
      left: air.left - all.left,
      right: all.right - air.right,
    };
    const from = now.current ?? goal;
    const length = now.current && !calmMotion() ? GLIDE : 0;
    const start = performance.now();
    let frame = 0;
    const step = (time: number) => {
      const t = length ? Math.min(1, Math.max(0, (time - start) / length)) : 1;
      const k = 1 - (1 - t) ** 3;
      const part = (key: keyof Padding) => from[key] + (goal[key] - from[key]) * k;
      const [top, bottom, left, right] = [part('top'), part('bottom'), part('left'), part('right')];
      now.current = { top, bottom, left, right };
      studio.setPadding(top, bottom, left, right);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(frame);
  }, [studio, root, width, height, shape]);
  // Leave the set as it was found.
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);
}
