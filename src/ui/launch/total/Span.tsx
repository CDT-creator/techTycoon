import type { CSSProperties } from 'react';
import type { Range } from '../../../business';

interface SpanProps {
  from: number;
  to: number;
  /** What was expected: the bright part of the line. */
  expected: Range;
  /** What it became. Null until it is known. */
  value: number | null;
  label: string;
  format(n: number): string;
}

/** A line from end to end, the part of it that was expected, and the mark where it really came to lie. */
export function Span({ from, to, expected, value, label, format }: SpanProps) {
  const at = (n: number) => `${Math.min(100, Math.max(0, ((n - from) / (to - from)) * 100))}%`;
  const place = {
    '--low': at(expected.low),
    '--high': at(expected.high),
    '--value': at(value ?? expected.middle),
  } as CSSProperties;
  return (
    <div className="total-span" style={place} data-known={value !== null || undefined}>
      <div aria-hidden>
        <i />
        <u />
      </div>
      <p>
        <small aria-hidden>{format(from)}</small>
        <span>{label}</span>
        <small aria-hidden>{format(to)}</small>
      </p>
    </div>
  );
}
