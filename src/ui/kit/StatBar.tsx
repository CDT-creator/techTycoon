import { type CSSProperties, useId } from 'react';

export interface StatBarProps {
  label: string;
  value: number;
  max?: number;
  format?(value: number): string;
  /** A line on the bar to compare with, such as a rival or the earlier value. */
  mark?: { value: number; label: string };
}

const whole = (n: number) => `${Math.round(n)}`;

export function StatBar({ label, value, max = 100, format = whole, mark }: StatBarProps) {
  const id = useId();
  const share = (n: number) => Math.min(1, Math.max(0, n / max));
  const style = { '--at': share(value), '--mark': share(mark?.value ?? 0) } as CSSProperties;
  return (
    <div className="k-bar" style={style}>
      <span id={id} className="k-label">
        {label}
      </span>
      <span className="k-bar-value figure">{format(value)}</span>
      <div
        className="k-bar-track"
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
      >
        <i className="k-bar-fill" />
        {mark && <i className="k-bar-mark" />}
      </div>
      {mark && (
        <span className="k-hint k-bar-note">
          <i className="k-bar-mark" />
          {mark.label}: {format(mark.value)}
        </span>
      )}
    </div>
  );
}
