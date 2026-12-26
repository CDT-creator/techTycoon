import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from 'react';
import { sound } from '../../audio';
import { calmMotion } from '../kit/shared';
import { FIRST_YEAR, LAST_YEAR, YEARS } from './blank';

interface YearDialProps {
  value: number;
  onChange(year: number): void;
}

/** Width of a year on the dial, in pixels. The same as in home.css. */
const STEP = 68;
const inRange = (year: number) => Math.min(LAST_YEAR, Math.max(FIRST_YEAR, year));

/** A strip of years that runs under a pointer, like the tuning dial of a radio. */
export function YearDial({ value, onChange }: YearDialProps) {
  const strip = useRef<HTMLDivElement>(null);
  const shown = useRef(value);
  const held = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const turnTo = (year: number, smooth = true) => {
    const left = (inRange(year) - FIRST_YEAR) * STEP;
    void strip.current!.scrollTo({
      left,
      behavior: smooth && !calmMotion() ? 'smooth' : 'instant',
    });
  };
  useEffect(() => {
    if (shown.current !== value) turnTo(value);
  }, [value]);
  useEffect(() => turnTo(shown.current, false), []);

  const settle = () => {
    const year = inRange(FIRST_YEAR + Math.round(strip.current!.scrollLeft / STEP));
    if (year === shown.current) return;
    shown.current = year;
    sound('tick');
    onChange(year);
  };
  const keys = (e: KeyboardEvent) => {
    const to: Record<string, number> = {
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      PageUp: value + 5,
      PageDown: value - 5,
      Home: FIRST_YEAR,
      End: LAST_YEAR,
    };
    const year = to[e.key];
    if (year === undefined) return;
    e.preventDefault();
    turnTo(year, false);
  };

  // Fingers scroll the strip by themselves. A mouse has to be helped.
  const press = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button === 0)
      held.current = { x: e.clientX, left: strip.current!.scrollLeft, moved: false };
  };
  const pull = (e: PointerEvent) => {
    const from = held.current;
    if (!from || !e.buttons) return;
    if (!from.moved && Math.abs(e.clientX - from.x) < 5) return;
    if (!from.moved) strip.current!.setPointerCapture(e.pointerId);
    from.moved = true;
    strip.current!.style.scrollSnapType = 'none';
    strip.current!.scrollLeft = from.left + from.x - e.clientX;
  };
  const release = () => {
    if (held.current?.moved) {
      turnTo(shown.current);
      strip.current!.style.scrollSnapType = '';
    }
    held.current = null;
  };

  return (
    <div className="home-dial">
      <div
        ref={strip}
        className="home-dial-strip"
        role="slider"
        tabIndex={0}
        aria-label="Technology year"
        aria-orientation="horizontal"
        aria-valuemin={FIRST_YEAR}
        aria-valuemax={LAST_YEAR}
        aria-valuenow={value}
        onScroll={settle}
        onKeyDown={keys}
        onPointerDown={press}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {YEARS.map((year) => (
          <span
            key={year}
            className="figure"
            data-on={year === value || undefined}
            onClick={() => turnTo(year)}
          >
            {year}
          </span>
        ))}
      </div>
    </div>
  );
}
