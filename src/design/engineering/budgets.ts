import { up } from './maths';
import type { Facts } from './measure';

export type BudgetId = 'space' | 'thickness' | 'heat' | 'hours';

/** One of the four things every phone runs out of. */
export interface Tightness {
  id: BudgetId;
  /** Share that is used up. Past 1 the budget is broken. */
  used: number;
  /** What the design asks for, and what there is, in cm³, mm, watts or hours. */
  need: number;
  have: number;
}

const LEAST = 0.1;
const tight = (id: BudgetId, need: number, have: number): Tightness => ({
  id,
  used: need / Math.max(have, LEAST),
  need,
  have,
});

/** The budgets of a phone, the tightest first. The sheet names it and the prototype asks about it. */
export function tightnessOf(f: Facts): Tightness[] {
  return [
    tight('space', f.space.used, f.space.total),
    tight('thickness', up(Math.max(...Object.values(f.needs))), f.body.thickness),
    tight('heat', f.load, f.carry),
    tight('hours', f.usual.day, f.hours),
  ].sort((a, b) => b.used - a.used);
}

/** The part that decides how thick a phone has to be. */
export function thickestNeed({ needs }: Facts): keyof Facts['needs'] {
  const [part] = Object.entries(needs).reduce((a, b) => (b[1] > a[1] ? b : a));
  return part as keyof Facts['needs'];
}
