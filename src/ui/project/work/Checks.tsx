import { Check, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Icon } from '../../kit';
import './work.css';

export interface CheckLine {
  text: string;
  /** Null while it has not been tried yet. */
  passed: boolean | null;
  /** Share of a budget that is used up, for a bar. */
  used?: number;
}

/** Things that are tried one after another. Each gets its mark when its turn comes. */
export function Checks({ lines, label }: { lines: readonly CheckLine[]; label: string }) {
  return (
    <ul className="checks" aria-label={label}>
      {lines.map(({ text, passed, used }) => (
        <li
          key={text}
          data-passed={passed ?? undefined}
          style={
            used === undefined ? undefined : ({ '--used': Math.min(1, used) } as CSSProperties)
          }
        >
          <i>{passed !== null && <Icon of={passed ? Check : X} size={15} />}</i>
          <span>{text}</span>
          {used !== undefined && passed !== null && (
            <b className="figure">{Math.max(0, 100 - Math.round(used * 100))}% to spare</b>
          )}
        </li>
      ))}
    </ul>
  );
}
