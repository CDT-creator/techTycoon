import type { CSSProperties } from 'react';
import { signed } from './format';

export interface Reason {
  text: string;
  /** Points added or taken away. */
  effect: number;
}
export interface ReasonListProps {
  reasons: Reason[];
  format?(effect: number): string;
}

const whole = (n: number) => `${Math.round(n)}`;

/** Why a score is what it is. */
export function ReasonList({ reasons, format = whole }: ReasonListProps) {
  const most = Math.max(1, ...reasons.map((r) => Math.abs(r.effect)));
  return (
    <ul className="k-reasons">
      {reasons.map((r) => (
        <li
          key={r.text}
          data-tone={r.effect > 0 ? 'good' : r.effect < 0 ? 'bad' : undefined}
          style={{ '--at': Math.abs(r.effect) / most } as CSSProperties}
        >
          <span className="k-reason-text">{r.text}</span>
          <i />
          <span className="k-reason-effect figure">{signed(r.effect, format)}</span>
        </li>
      ))}
    </ul>
  );
}
