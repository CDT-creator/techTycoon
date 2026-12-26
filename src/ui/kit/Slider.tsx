import { RotateCcw } from 'lucide-react';
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { measure, snapTo } from './format';
import { IconButton } from './IconButton';

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Marked on the track. Double-tap or the reset button returns to it. */
  standard?: number;
  /** Written after the number: "mm". For anything else use `format`. */
  unit?: string;
  format?(value: number): string;
  /** Words under each end, such as "Flat" and "Curved". */
  ends?: [string, string];
  onChange(value: number): void;
}

/** Pixels a finger may drift and still count as a tap. */
const SLOP = 5;

/**
 * Drags sideways only. A swipe that starts here but goes up or down is left to
 * the panel, so scrolling past a slider never changes it.
 */
export function Slider(p: SliderProps) {
  const { value, min, max, step = 1, standard } = p;
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const grip = useRef({ x: 0, y: 0, offset: 0, on: false, ignored: false });
  const lastTap = useRef(0);
  const [held, setHeld] = useState(false);
  const share = (v: number) => (Math.min(max, Math.max(min, v)) - min) / (max - min || 1);
  const show = p.format ?? ((v: number) => measure(v, step, p.unit));

  const set = (v: number) => {
    const next = snapTo(v, min, max, step);
    if (next !== value) p.onChange(next);
  };
  const reset = () => standard !== undefined && set(standard);
  /** Middle of the thumb and the distance it can travel. */
  const place = () => {
    const box = track.current!.getBoundingClientRect();
    return { left: box.left, width: box.width, thumb: box.left + share(value) * box.width };
  };
  const follow = (x: number) => {
    const { left, width } = place();
    set(min + ((x - grip.current.offset - left) / width) * (max - min));
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    const reach = e.clientX - place().thumb;
    const onThumb = Math.abs(reach) < 24;
    grip.current = {
      x: e.clientX,
      y: e.clientY,
      offset: onThumb ? reach : 0,
      on: false,
      ignored: false,
    };
    setHeld(onThumb);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!e.buttons || g.ignored) return;
    if (!g.on) {
      const dx = Math.abs(e.clientX - g.x);
      const dy = Math.abs(e.clientY - g.y);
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
    follow(e.clientX);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    setHeld(false);
    if (g.on || g.ignored || e.button > 0) return;
    const again = e.timeStamp - lastTap.current < 320;
    lastTap.current = again ? 0 : e.timeStamp;
    if (again) reset();
    else follow(e.clientX);
  };
  const keys = (e: KeyboardEvent) => {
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

  const changed = standard !== undefined && value !== standard;
  return (
    <div className="k-slider" data-held={held || undefined}>
      <div className="k-slider-top">
        <span id={id} className="k-label">
          {p.label}
        </span>
        {standard !== undefined && (
          <IconButton
            label={`Reset ${p.label.toLowerCase()} to ${show(standard)}`}
            icon={RotateCcw}
            className="k-slider-reset"
            data-shown={changed || undefined}
            disabled={!changed}
            onClick={reset}
          />
        )}
        <span className="k-slider-value figure">{show(value)}</span>
      </div>
      <div
        className="k-slider-area"
        style={
          {
            '--at': share(value),
            '--standard': standard === undefined ? 0 : share(standard),
          } as CSSProperties
        }
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => setHeld(false)}
      >
        <div className="k-slider-track" ref={track}>
          <i className="k-slider-fill" />
          {standard !== undefined && <i className="k-slider-tick" />}
          <div
            className="k-slider-thumb"
            role="slider"
            tabIndex={0}
            aria-labelledby={id}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={show(value)}
            onKeyDown={keys}
          >
            <output className="k-slider-bubble figure" aria-hidden>
              {show(value)}
            </output>
          </div>
        </div>
      </div>
      {p.ends && (
        <div className="k-slider-ends" aria-hidden>
          <span>{p.ends[0]}</span>
          <span>{p.ends[1]}</span>
        </div>
      )}
    </div>
  );
}
