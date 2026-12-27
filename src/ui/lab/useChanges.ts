import { useEffect, useRef, useState } from 'react';
import { touch } from '../../app/touch';

/** How long a change stays beside its figure. */
const FLASH = 2400;
/** Milliseconds between two changes that still belong to one movement of the hand. */
const JOINED = 900;

/** Whether the last change, made at some time, belongs to the same movement as one made now. */
const sameMove = (at: number, now: number) =>
  now - at < JOINED || (touch.began <= at && now - touch.ended < JOINED);

/**
 * What the last change did to each of some figures. Moves that follow each other quickly, or
 * under one finger however long it lies there, count from where the first one began.
 */
export function useChanges(values: number[]): number[] {
  const from = useRef({ values, at: 0 });
  const last = useRef(values);
  const [changes, setChanges] = useState(() => values.map(() => 0));
  const key = values.map((v) => v.toFixed(3)).join();
  useEffect(() => {
    const before = last.current;
    last.current = values;
    if (before.every((v, i) => v === values[i])) return undefined;
    const now = Date.now();
    if (!sameMove(from.current.at, now)) from.current.values = before;
    from.current.at = now;
    const start = from.current.values;
    setChanges(values.map((v, i) => v - start[i]!));
    const timer = setTimeout(() => setChanges(values.map(() => 0)), FLASH);
    return () => clearTimeout(timer);
    // The key says when a figure has really moved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return changes;
}
