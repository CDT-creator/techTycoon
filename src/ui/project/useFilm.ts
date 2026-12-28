import { useCallback, useEffect, useState } from 'react';
import { calmMotion } from '../kit/shared';

export interface Film {
  /** Which beat is on, from 0. Once it is over, the number of beats. */
  beat: number;
  over: boolean;
  /** On to the next beat at once. */
  next(): void;
  /** Straight to the question. */
  skip(): void;
}

/** Films that have run to their end. They are not shown again when the player comes back to a question. */
const seen = new Set<string>();

/**
 * The short film before a question: one beat after another, each as many milliseconds as `beats` says.
 * `key` names the phone, the stop and the round. A film that `waits` stays at its first beat until its page is open.
 */
export function useFilm(key: string, beats: readonly number[], waits = false): Film {
  const end = beats.length;
  const [beat, setBeat] = useState(() => (seen.has(key) || calmMotion() ? end : 0));
  const over = beat >= end;
  const length = beats[beat];
  useEffect(() => {
    if (length === undefined) {
      seen.add(key);
      return undefined;
    }
    if (waits) return undefined;
    const timer = setTimeout(() => setBeat((b) => b + 1), length);
    return () => clearTimeout(timer);
  }, [key, beat, length, waits]);
  const next = useCallback(() => setBeat((b) => Math.min(end, b + 1)), [end]);
  const skip = useCallback(() => setBeat(end), [end]);
  return { beat, over, next, skip };
}
