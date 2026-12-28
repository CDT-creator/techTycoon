import { useEffect, useMemo, useState } from 'react';
import type { PhoneDesign } from '../../design/types';
import { type GameState, useGame } from '../../state/store';
import { figuresOf } from '../design/figures';
import type { Choice, Effect } from '../kit';
import { onSale } from '../kit/arrange';
import type { Differences } from '../kit/OptionCard';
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

/** What the phone would be with a choice: its whole cost, and what is given and taken. */
interface Outcome {
  cost: number;
  effects: Effect[];
}
interface Known {
  /** What the phone cost when the answers were worked out. */
  cost: number;
  outcomes: ReadonlyMap<string, Outcome>;
}
const NOTHING: Known = { cost: 0, outcomes: new Map() };

/**
 * What each of some choices would do to the phone on the bench, worked out from their own
 * actions a few at a time, once the hand is still. Until then the last answers stand.
 */
export function useOutcomes<T extends Choice>(
  options: readonly T[],
  inUse: string,
  choose: (option: T) => void,
): { effects(id: string): Effect[] | undefined; differences: Differences } {
  const design = useGame(phoneOnBench);
  const [known, setKnown] = useState(NOTHING);
  const offered = useStable((shelves: PhoneDesign) => {
    const chosen = new Set([inUse]);
    return options.filter((o) => onSale(o, shelves, chosen));
  });
  const run = useStable(choose);
  // Pages may write the list anew each time, so it is known by what is in it.
  const ids = options.map((o) => o.id).join();
  useEffect(() => {
    if (!design) return undefined;
    const next = new Map<string, Outcome>();
    const costOf = (d: PhoneDesign) => figuresOf(d).cost.total;
    const left = offered(design);
    const work = () => {
      const until = performance.now() + SLICE;
      while (left.length && performance.now() < until) {
        const option = left.shift()!;
        const phone = (option.id !== inUse && outcomeOf(() => run(option))) || design;
        next.set(option.id, { cost: costOf(phone), effects: effectsOf(design, phone) });
      }
      if (left.length) timer = window.setTimeout(work, 16);
      else setKnown({ cost: costOf(design), outcomes: next });
    };
    let timer = window.setTimeout(work, SETTLED);
    return () => clearTimeout(timer);
  }, [design, ids, inUse, offered, run]);
  return useMemo(() => {
    const { cost, outcomes } = known;
    // Against the one in use, and not the phone of this moment: so they hold while a dial
    // moves, and turn round at once when another card is chosen.
    const now = outcomes.get(inUse)?.cost ?? cost;
    return {
      effects: (id) => outcomes.get(id)?.effects,
      differences: new Map([...outcomes].map(([id, o]) => [id, o.cost - now])),
    };
  }, [known, inUse]);
}
