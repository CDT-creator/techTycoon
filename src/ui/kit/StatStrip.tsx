import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { changes, signed } from './format';
import { useEdges } from './shared';

export interface Stat {
  id: string;
  label: string;
  value: number;
  format(value: number): string;
  /** Which way is an improvement. Leave out when neither is. */
  better?: 'more' | 'less';
}
export interface StatStripProps {
  label: string;
  /** Three to five fit a phone. More will scroll. */
  stats: Stat[];
}

/** How long a difference stays up after the last change. */
const HOLD = 2200;
/** Quiet time before a change is read out. */
const PAUSE = 700;

/**
 * Live figures. A figure that changes shows by how much in place of its label for
 * a moment; a run of changes, such as a slider drag, counts as one. Give it a
 * `key` per design, so opening another one is not shown as a change.
 */
export function StatStrip({ label, stats }: StatStripProps) {
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  const { moved, said } = useChanges(stats);
  return (
    <div className="k-strip-wrap" role="group" aria-label={label}>
      <div
        ref={row}
        className="k-strip k-scroller"
        style={{ '--count': stats.length } as CSSProperties}
      >
        {stats.map((s) => {
          const by = moved[s.id] ?? 0;
          const text = signed(by, s.format);
          const shown = by !== 0 && text !== s.format(0);
          return (
            <div key={s.id} className="k-stat" data-moved={shown || undefined}>
              <span className="k-stat-value figure">{s.format(s.value)}</span>
              <span className="k-stat-label">{s.label}</span>
              {shown && (
                <span className="k-stat-change figure" data-tone={tone(by, s.better)}>
                  <Arrow up={by > 0} hollow={tone(by, s.better) === 'bad'} />
                  {text}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="visually-hidden" role="status">
        {said}
      </p>
    </div>
  );
}

function tone(by: number, better: Stat['better']): 'good' | 'bad' | 'plain' {
  if (!better) return 'plain';
  return by > 0 === (better === 'more') ? 'good' : 'bad';
}

const TONE_WORDS = { good: ', better', bad: ', worse', plain: '' };

/** Points the way the figure went. Solid for better, hollow for worse. */
function Arrow({ up, hollow }: { up: boolean; hollow: boolean }) {
  return (
    <svg viewBox="0 0 10 9" width="10" height="9" aria-hidden>
      <path
        d={up ? 'M5 1.2L9 7.8H1z' : 'M5 7.8L1 1.2h8z'}
        fill={hollow ? 'none' : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function useChanges(stats: Stat[]) {
  const now = Object.fromEntries(stats.map((s) => [s.id, s.value]));
  const before = useRef(now);
  const [moved, setMoved] = useState<Record<string, number>>({});
  const [said, setSaid] = useState('');
  useEffect(() => {
    const difference = changes(before.current, now);
    setMoved(difference);
    const words = stats
      .filter((s) => difference[s.id])
      .map((s) => {
        const by = difference[s.id]!;
        return `${s.label} ${signed(by, s.format)}${TONE_WORDS[tone(by, s.better)]}`;
      })
      .join(', ');
    const say = setTimeout(() => setSaid(words), PAUSE);
    const settle = setTimeout(() => {
      before.current = now;
      setMoved({});
      setSaid('');
    }, HOLD);
    return () => {
      clearTimeout(say);
      clearTimeout(settle);
    };
    // Only the figures themselves matter; formats and objects are new every time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(now)]);
  return { moved, said };
}
