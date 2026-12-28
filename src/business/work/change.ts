import { choices } from '../../design/catalog';
import { limits } from '../../design/engineering';
import { find } from '../../design/engineering/parts';
import type { Finish, PhoneDesign } from '../../design/types';
import { stopsOf } from '../../design/worked';

/** A change of design that the bench or the factory proposes. */
export type Change = (d: PhoneDesign) => PhoneDesign;

type Group = 'inside' | 'display' | 'camera' | 'body' | 'frame' | 'back' | 'front' | 'brand';
export const set =
  <K extends Group>(group: K, values: Partial<PhoneDesign[K]>): Change =>
  (d) => ({ ...d, [group]: { ...d[group], ...values } });
export const both =
  (first: Change, then: Change): Change =>
  (d) =>
    then(first(d));

/** On the steps of a dial, and never past its ends. */
export function onDial(
  key: keyof typeof limits,
  value: number,
  way: 'near' | 'up' | 'down' = 'near',
) {
  const { min, max, step } = limits[key];
  const steps = value / step;
  const at = {
    near: Math.round(steps),
    up: Math.ceil(steps - 1e-6),
    down: Math.floor(steps + 1e-6),
  };
  return Number(Math.min(max, Math.max(min, at[way] * step)).toFixed(2));
}

/** Swaps a material, keeping the finish where the new one can take it. */
export const remake =
  (part: 'frame' | 'back', material: string): Change =>
  (d) => {
    const { finishes } = find[part](material);
    const finish = finishes.includes(d[part].finish) ? d[part].finish : finishes[0]!;
    return set(part, { material, finish })(d);
  };

/** The first of some finishes that a part can have and does not have yet. */
export function otherFinish(d: PhoneDesign, part: 'frame' | 'back', wanted: Finish[]) {
  const { finishes } = find[part](d[part].material);
  return wanted.find((finish) => finish !== d[part].finish && finishes.includes(finish));
}

/** Whether something could be had in the year of a phone. */
export const sold = (group: keyof typeof choices, id: string, year: number) =>
  (choices[group].find((o) => o.id === id)?.year ?? Infinity) <= year;

/** Whether a phone can still be built after a change, or at least no worse than before. */
export function buildable(before: PhoneDesign, after: PhoneDesign): boolean {
  const known = new Set(stopsOf(before).map((p) => p.title));
  return stopsOf(after).every((p) => known.has(p.title));
}
