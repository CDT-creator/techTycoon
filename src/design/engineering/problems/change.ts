import type { PhoneDesign } from '../../types';
import { find } from '../parts';
import type { Problem, ProblemGroup } from '../types';

export type Change = (d: PhoneDesign) => PhoneDesign;
export type Fix = NonNullable<Problem['fix']>;

export const set =
  <K extends ProblemGroup>(part: K, values: Partial<PhoneDesign[K]>): Change =>
  (d) => ({ ...d, [part]: { ...d[part], ...values } });
export const each =
  (...changes: Change[]): Change =>
  (d) =>
    changes.reduce((done, change) => change(done), d);
export const fix = (label: string, ...changes: Change[]): Fix => ({
  label,
  apply: each(...changes),
});
export const inBox = (d: PhoneDesign, ...ids: string[]) =>
  ids.some((id) => d.box.contents.includes(id));
export const pack =
  (add: string[], remove: string[] = []): Change =>
  (d) => {
    const kept = d.box.contents.filter((id) => !remove.includes(id) && !add.includes(id));
    return set('box', { contents: [...kept, ...add] })(d);
  };
/** Swaps a material, keeping the finish when the new one can take it. */
export const remake =
  (part: 'frame' | 'back', material: string): Change =>
  (d) => {
    const { finishes } = find[part](material);
    const finish = finishes.includes(d[part].finish) ? d[part].finish : finishes[0]!;
    return set(part, { material, finish })(d);
  };
