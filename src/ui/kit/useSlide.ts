import { type KeyboardEvent, type PointerEvent, type RefObject, useRef, useState } from 'react';
import { boxOf, point } from '../../app/turn';
import { snapTo } from './format';

interface Slide {
  track: RefObject<HTMLElement | null>;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Returned to by a double tap. */
  standard?: number;
  set(value: number): void;
}

/** Pixels a finger may drift and still count as a tap. */
const SLOP = 5;
/** No finger has this number. */
const NOBODY = -1;

/**
 * Sideways dragging for a track with a thumb. A swipe that starts here but goes
 * up or down is left to the panel, so scrolling past never changes anything.
 */
export function useSlide({ track, value, min, max, step, standard, set: change }: Slide) {
  /** `finger` is the one that came down on the track. What another one does is not meant for it. */
  const grip = useRef({ finger: NOBODY, x: 0, y: 0, offset: 0, on: false, ignored: false });
  const lastTap = useRef(0);
  const [held, setHeld] = useState(false);
  const share = (v: number) => (Math.min(max, Math.max(min, v)) - min) / (max - min || 1);

  const set = (v: number) => {
    const next = snapTo(v, min, max, step);
    if (next !== value) change(next);
  };
  const reset = () => standard !== undefined && set(standard);
  /** Middle of the thumb and the distance it can travel. */
  const place = () => {
    const box = boxOf(track.current!);
    return { left: box.left, width: box.width, thumb: box.left + share(value) * box.width };
  };
  const follow = (x: number) => {
    const { left, width } = place();
    set(min + ((x - grip.current.offset - left) / width) * (max - min));
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    // The first finger always begins anew, as the lift of a mouse beside the track is never heard of.
    if (e.button > 0 || (grip.current.finger !== NOBODY && !e.isPrimary)) return;
    const at = point(e);
    const reach = at.x - place().thumb;
    const onThumb = Math.abs(reach) < 24;
    const offset = onThumb ? reach : 0;
    grip.current = { finger: e.pointerId, ...at, offset, on: false, ignored: false };
    setHeld(onThumb);
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    if (!e.buttons || g.ignored || e.pointerId !== g.finger) return;
    const at = point(e);
    if (!g.on) {
      const dx = Math.abs(at.x - g.x);
      const dy = Math.abs(at.y - g.y);
      if (Math.max(dx, dy) < SLOP) return;
      if (dy > dx) {
        g.ignored = true;
        setHeld(false);
        return;
      }
      g.on = true;
      setHeld(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    follow(at.x);
  };
  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    if (e.pointerId !== g.finger) return;
    grip.current = { ...g, finger: NOBODY };
    setHeld(false);
    if (g.on || g.ignored) return;
    const again = e.timeStamp - lastTap.current < 320;
    lastTap.current = again ? 0 : e.timeStamp;
    if (again && standard !== undefined) reset();
    else follow(point(e).x);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const big = Math.max(step, snapTo((max - min) / 10, 0, max - min, step));
    const to: Record<string, number | undefined> = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      PageUp: value + big,
      PageDown: value - big,
      Home: min,
      End: max,
      Backspace: standard,
    };
    const next = to[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  };
  const onPointerCancel = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerId !== grip.current.finger) return;
    grip.current.finger = NOBODY;
    setHeld(false);
  };
  return {
    held,
    share,
    set,
    reset,
    // Marked, so that two quick taps on it count as such. See app/echo.
    area: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, 'data-press': '' },
    onKeyDown,
  };
}
