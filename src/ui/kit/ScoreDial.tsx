import type { CSSProperties } from 'react';

export interface ScoreDialProps {
  /** 0 to 100. */
  value: number;
  label: string;
  /** Pixels across. Below 72 only the number shows; the label is still read out. */
  size?: number;
}

const TICKS = 41;
const SWEEP = 270;

/** A score on a ring of fine marks, like the scale on a lens. */
export function ScoreDial({ value, label, size = 112 }: ScoreDialProps) {
  const score = Math.round(Math.min(100, Math.max(0, value)));
  const lit = (score / 100) * (TICKS - 1);
  return (
    <div
      className="k-dial"
      style={{ '--size': `${size}px` } as CSSProperties}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
    >
      <svg viewBox="-50 -50 100 100" aria-hidden>
        {Array.from({ length: TICKS }, (_, i) => (
          <line
            key={i}
            y1={i % 10 === 0 ? -36 : -40}
            y2={-48}
            transform={`rotate(${(i / (TICKS - 1) - 0.5) * SWEEP})`}
            data-lit={score > 0 && i <= lit ? true : undefined}
            style={{ transitionDelay: `${i * 8}ms` }}
          />
        ))}
      </svg>
      <span className="k-dial-value figure">{score}</span>
      {size >= 72 && <span className="k-dial-label">{label}</span>}
    </div>
  );
}
