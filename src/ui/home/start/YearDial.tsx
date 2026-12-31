import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from 'react';
import { point } from '../../../app/turn';
import { sound } from '../../../audio';
import { FIRST_YEAR, LAST_YEAR, YEARS } from '../../../design/years';
import { calmMotion } from '../../kit/shared';

interface YearDialProps {
  value: number;
  onChange(year: number): void;
  /** Years with something in them worth stopping for, marked with a dot. */
  marks: ReadonlySet<number>;
  /** The dial ends here. Without it, it runs to the last year of the game. */
  last?: number;
}

/** Width of a year on the dial, in pixels. The same as in start.css. */
const STEP = 84;

/** A long scale of years that runs under a pointer, like the tuning dial of a radio. */
export function YearDial({ value, onChange, marks, last = LAST_YEAR }: YearDialProps) {
  const inRange = (year: number) => Math.min(last, Math.max(FIRST_YEAR, year));
  const strip = useRef<HTMLDivElement>(null);
  const shown = useRef(value);
  /** Where the dial is running by itself. The years it passes on the way are not meant. */
  const bound = useRef<number | null>(null);
  const held = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const turnTo = (year: number, smooth = true) => {
    const left = (inRange(year) - FIRST_YEAR) * STEP;
    void strip.current!.scrollTo({
      left,
      behavior: smooth && !calmMotion() ? 'smooth' : 'instant',
    });
  };
  useEffect(() => {
    if (shown.current === value) return;
    bound.current = value;
    turnTo(value);
  }, [value]);
  useEffect(() => turnTo(shown.current, false), []);

  // Browsers stop on a year by themselves, except when the game is drawn turned.
  const rest = useRef(0);
  useEffect(() => () => clearTimeout(rest.current), []);
  const settle = () => {
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => {
      if (!held.current) turnTo(shown.current);
    }, 180);
    const year = inRange(FIRST_YEAR + Math.round(strip.current!.scrollLeft / STEP));
    if (year === shown.current) return;
    shown.current = year;
    if (bound.current !== null) {
      if (bound.current === year) bound.current = null;
      return;
    }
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
      End: last,
    };
    const year = to[e.key];
    if (year === undefined) return;
    e.preventDefault();
    bound.current = null;
    turnTo(year, false);
  };

  // Fingers scroll the strip by themselves. A mouse has to be helped.
  const press = (e: PointerEvent) => {
    bound.current = null;
    if (e.pointerType === 'mouse' && e.button === 0)
      held.current = { x: point(e).x, left: strip.current!.scrollLeft, moved: false };
  };
  const pull = (e: PointerEvent) => {
    const from = held.current;
    if (!from || !e.buttons) return;
    const by = from.x - point(e).x;
    if (!from.moved && Math.abs(by) < 5) return;
    if (!from.moved) strip.current!.setPointerCapture(e.pointerId);
    from.moved = true;
    strip.current!.style.scrollSnapType = 'none';
    strip.current!.scrollLeft = from.left + by;
  };
  const release = () => {
    if (held.current?.moved) {
      turnTo(shown.current);
      strip.current!.style.scrollSnapType = '';
    }
    held.current = null;
  };

  return (
    <div className="start-dial">
      <div
        ref={strip}
        className="start-dial-strip"
        role="slider"
        tabIndex={0}
        aria-label="Year"
        aria-orientation="horizontal"
        aria-valuemin={FIRST_YEAR}
        aria-valuemax={last}
        aria-valuenow={value}
        onScroll={settle}
        onKeyDown={keys}
        onPointerDown={press}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerCancel={release}
        onWheel={() => {
          bound.current = null;
        }}
      >
        {YEARS.filter((year) => year <= last).map((year) => (
          <span
            key={year}
            data-on={year === value || undefined}
            data-mark={marks.has(year) || undefined}
            onClick={() => turnTo(year)}
          >
            <b className="figure">{year}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
