import type { Facts } from '../../../design/engineering';
import type { BudgetId } from '../../../design/engineering/budgets';
import type { PhoneDesign } from '../../../design/types';
import type { Place } from '../../types';
import type { Row } from '../waysOut';

/** What can be wrong with the first phone that works: the four budgets, and what only a hand finds out. */
export type TroubleId =
  BudgetId | 'signal' | 'lens' | 'light' | 'keys' | 'buttons' | 'sound' | 'weight' | 'frame';

/** What a phone asks for and what there is, in the unit of the trouble. */
export interface Asked {
  need: number;
  have: number;
}

/** One kind of trouble. */
export interface Kind {
  id: TroubleId;
  place: Place;
  /** How it stands on paper. Null where a phone has nothing that could go wrong like this. */
  drawn(f: Facts): Asked | null;
  /**
   * By how much the real thing turns out worse, as a share: a little for a plain phone, and more with
   * everything that is new, dense, thin or fancy.
   */
  slips(f: Facts): number;
  /** The same share for an ordinary trouble of this kind, to tell which of several is the worst. */
  usual: number;
  /** The figures are written to this step. */
  step: number;
  says(f: Facts, real: Asked, over: number): string;
  /** What money does for it. The design stays as it was drawn. */
  paid: string;
  /** Everything worth trying, the likeliest first. Only what really cures it is kept. */
  tries(d: PhoneDesign, f: Facts): Row[];
}
