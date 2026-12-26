import { type CSSProperties, type ReactNode, useCallback, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStudio } from '../../app/studio';
import { cx } from '../kit';
import { calmMotion } from '../kit/shared';
import './home.css';

export interface StageProps {
  /** Names the panel for screen readers. */
  label: string;
  /** Set on the backdrop above the product. */
  top?: ReactNode;
  /** Set on the backdrop under the product: the main button. */
  foot?: ReactNode;
  /** Printed very large on the backdrop, behind the product. */
  poster?: string;
  /** Slides the panel out of the way and gives the product the whole screen. */
  away?: boolean;
  /** Lets the panel take nearly all the height, for long pages. */
  tall?: boolean;
  className?: string;
  children: ReactNode;
}

const GLIDE = 340;

/**
 * The photo set of the hub: words at the top, the 3D product in the space that is
 * left, and a panel under it, or beside it on a wide screen.
 */
export function Stage({ label, top, foot, poster, away, tall, className, children }: StageProps) {
  const root = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  useRoom(root, words, !!away, !!tall);
  return (
    <div ref={root} className={cx('home-stage', className)} data-away={away || undefined}>
      <div className="home-top">{top}</div>
      <div className="home-air" />
      <div className="home-foot">{foot}</div>
      <section
        className="home-panel"
        aria-label={label}
        data-tall={tall || undefined}
        inert={away || undefined}
      >
        {children}
      </section>
      {poster && <Poster ref={words} text={poster} />}
    </div>
  );
}

/** Sits behind the canvas, so the product and its shadow fall across the letters. */
function Poster({ ref, text }: { ref: React.Ref<HTMLDivElement>; text: string }) {
  return createPortal(
    <div ref={ref} className="home-poster" aria-hidden>
      <span className="figure" style={{ '--letters': text.length } as CSSProperties}>
        {text}
      </span>
    </div>,
    document.body,
  );
}

/** Tells the studio which part of the canvas is free, and glides there when that changes. */
function useRoom(
  root: React.RefObject<HTMLDivElement | null>,
  words: React.RefObject<HTMLDivElement | null>,
  away: boolean,
  tall: boolean,
) {
  const { studio } = useStudio();
  const now = useRef<{ top: number; bottom: number } | null>(null);
  const frame = useRef(0);

  const measure = useCallback(() => {
    const stage = root.current!;
    const air = stage.querySelector('.home-air')!.getBoundingClientRect();
    const all = stage.getBoundingClientRect();
    if (words.current) {
      words.current.style.top = `${air.top - all.top}px`;
      words.current.style.width = `${air.width}px`;
    }
    // Messages appear over the product, never over the buttons.
    const lift = tall ? 0 : Math.round(all.bottom - air.bottom);
    document.documentElement.style.setProperty('--toast-lift', `${lift}px`);
    const goal = {
      top: air.top - all.top,
      bottom: away ? 24 : all.bottom - air.bottom,
    };
    const from = now.current;
    cancelAnimationFrame(frame.current);
    if (!studio) return;
    if (!from || calmMotion()) {
      now.current = goal;
      studio.setPadding(goal.top, goal.bottom);
      return;
    }
    const start = performance.now();
    const step = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / GLIDE));
      const k = 1 - (1 - t) ** 3;
      const part = (key: 'top' | 'bottom') => from[key] + (goal[key] - from[key]) * k;
      now.current = { top: part('top'), bottom: part('bottom') };
      studio.setPadding(now.current.top, now.current.bottom);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [root, words, studio, away, tall]);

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
