import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';
import { useStudio } from '../../app/studio';
import { boxOf } from '../../app/turn';
import type { Padding } from '../../three/studio';
import { calmMotion } from '../kit/shared';
import './home.css';

export interface StageProps {
  /** Names the panel for screen readers. */
  label: string;
  /** Set on the backdrop above the product. */
  top?: ReactNode;
  /** Slides the panel out of the way and gives the product the whole screen. */
  away?: boolean;
  /** Lets the panel take nearly all the height, for long pages. */
  tall?: boolean;
  /** Where the product goes, when that is a place in a room and not the middle of the set. */
  place?: CSSProperties;
  children: ReactNode;
}

const GLIDE = 340;

/**
 * A photo set: words at the top, the 3D product in the space that is left, and a
 * panel beside it, or under it on an upright tablet.
 */
export function Stage({ label, top, away, tall, place, children }: StageProps) {
  const root = useRef<HTMLDivElement>(null);
  useSpace(root, !!away, !!tall);
  return (
    <div ref={root} className="home-stage" data-away={away || undefined}>
      <div className="home-top">{top}</div>
      <div className="home-air" style={away ? undefined : place} />
      <section
        className="home-panel"
        aria-label={label}
        data-tall={tall || undefined}
        data-clear
        inert={away || undefined}
      >
        {children}
      </section>
    </div>
  );
}

/** Tells the studio which part of the canvas is free, and glides there when that changes. */
function useSpace(root: RefObject<HTMLDivElement | null>, away: boolean, tall: boolean) {
  const { studio } = useStudio();
  const now = useRef<Padding | null>(null);
  const frame = useRef(0);

  const measure = useCallback(() => {
    const stage = root.current!;
    const air = boxOf(stage.querySelector('.home-air')!);
    const all = boxOf(stage);
    // Messages appear over the product, never over the buttons.
    const lift = tall ? 0 : Math.round(all.bottom - air.bottom);
    document.documentElement.style.setProperty('--toast-lift', `${lift}px`);
    cancelAnimationFrame(frame.current);
    if (!studio) return;
    const canvas = boxOf(studio.renderer.domElement);
    const goal: Padding = {
      top: air.top - all.top,
      bottom: away ? 24 : all.bottom - air.bottom,
      left: away ? 0 : air.left - canvas.left,
      right: away ? 0 : canvas.right - air.right,
    };
    const from = now.current;
    if (!from || calmMotion()) {
      now.current = goal;
      studio.setPadding(goal.top, goal.bottom, goal.left, goal.right);
      return;
    }
    const start = performance.now();
    const step = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / GLIDE));
      const k = 1 - (1 - t) ** 3;
      const part = (key: keyof Padding) => from[key] + (goal[key] - from[key]) * k;
      const [up, down, left, right] = [part('top'), part('bottom'), part('left'), part('right')];
      now.current = { top: up, bottom: down, left, right };
      studio.setPadding(up, down, left, right);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [root, studio, away, tall]);

  useLayoutEffect(() => {
    const watch = new ResizeObserver(measure);
    watch.observe(root.current!);
    for (const part of root.current!.children) watch.observe(part);
    measure();
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [root, measure]);
  // Leave the set as it was found.
  useLayoutEffect(
    () => () => {
      studio?.setPadding(0, 0);
      document.documentElement.style.removeProperty('--toast-lift');
    },
    [studio],
  );
}
