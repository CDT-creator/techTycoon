import { RotateCcw } from 'lucide-react';
import { type CSSProperties, useId, useRef } from 'react';
import { measure } from './format';
import { IconButton } from './IconButton';
import { useSlide } from './useSlide';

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

/** For amounts that have no place in the market, such as how strongly a pattern shows. */
export function Slider(p: SliderProps) {
  const { value, min, max, step = 1, standard } = p;
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const { held, share, reset, area, onKeyDown } = useSlide({
    track,
    value,
    min,
    max,
    step,
    standard,
    set: p.onChange,
  });
  const show = p.format ?? ((v: number) => measure(v, step, p.unit));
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
        {...area}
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
            onKeyDown={onKeyDown}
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
