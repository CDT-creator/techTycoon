import { useLayoutEffect, useRef } from 'react';
import type { Pen } from './brushes';

/** How many finished pictures are kept, so a list opens at once the second time. */
const KEPT = 260;
const kept = new Map<string, HTMLCanvasElement>();
const waiting = new Map<HTMLCanvasElement, () => void>();
let working = 0;

/** Paints for a few milliseconds a frame, so opening a long list never stutters. */
function work() {
  const until = performance.now() + 7;
  for (const [canvas, job] of waiting) {
    waiting.delete(canvas);
    job();
    if (performance.now() > until) break;
  }
  working = waiting.size ? requestAnimationFrame(work) : 0;
}

interface PaintedProps {
  /** Two pictures with the same name are the same picture. */
  name: string;
  /** Size in CSS pixels. It is painted sharper on a sharp screen. */
  width: number;
  height: number;
  paint(c: Pen, w: number, h: number): void;
  className?: string;
}

export function Painted({ name, width, height, paint, className }: PaintedProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ratio = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  const key = `${name} ${w}x${h}`;
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const show = () => {
      const picture = kept.get(key) ?? make(key, w, h, paint);
      canvas.getContext('2d')!.clearRect(0, 0, w, h);
      canvas.getContext('2d')!.drawImage(picture, 0, 0);
    };
    if (kept.has(key)) return show();
    waiting.set(canvas, show);
    working ||= requestAnimationFrame(work);
    return () => void waiting.delete(canvas);
    // `name` says everything about `paint`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, w, h]);
  return <canvas ref={ref} width={w} height={h} className={className} />;
}

export function blank(w: number, h: number): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

function make(key: string, w: number, h: number, paint: PaintedProps['paint']) {
  const c = blank(w, h);
  paint(c, w, h);
  kept.set(key, c.canvas);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value!);
  return c.canvas;
}

/** The same run of numbers for the same seed, so a picture never changes between visits. */
export function dice(seed: number): () => number {
  let n = seed;
  return () => {
    n = (n * 16807 + 11) % 2147483647;
    return n / 2147483647;
  };
}
