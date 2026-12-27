import { useEffect, useState } from 'react';
import type { PhoneDesign } from '../../design/types';
import { type GameState, useGame } from '../../state/store';
import type { Effect } from '../kit';
import { useStable } from '../kit/shared';
import { effectsOf } from './effects';
import { outcomeOf } from './trying';

/** Milliseconds a design has to stay as it is, and how long the sums may hold up a picture. */
const SETTLED = 250;
const SLICE = 5;

const phoneOnBench = ({ stack, designs }: GameState): PhoneDesign | undefined => {
  const screen = stack.at(-1)!;
  return 'id' in screen ? designs.find((d) => d.id === screen.id) : undefined;
};

/**
 * What each of some choices would give and take, worked out from their own actions a
 * few at a time, once the hand is still. Until then the last answers stand.
 */
export function useEffectsOf<T extends { id: string; year?: number }>(
  options: readonly T[],
  year: number,
  choose: (option: T) => void,
): Map<string, Effect[]> {
  const design = useGame(phoneOnBench);
  const [known, setKnown] = useState(() => new Map<string, Effect[]>());
  const run = useStable(choose);
  useEffect(() => {
    if (!design) return undefined;
    const next = new Map<string, Effect[]>();
    const left = options.filter((o) => (o.year ?? 0) <= year);
    const work = () => {
      const until = performance.now() + SLICE;
      while (left.length && performance.now() < until) {
        const option = left.shift()!;
        const phone = outcomeOf(() => run(option));
        if (phone) next.set(option.id, effectsOf(design, phone));
      }
      if (left.length) timer = window.setTimeout(work, 16);
      else setKnown(next);
    };
    let timer = window.setTimeout(work, SETTLED);
    return () => clearTimeout(timer);
  }, [design, options, year, run]);
  return known;
}
