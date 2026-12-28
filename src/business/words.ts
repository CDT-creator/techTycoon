import type { BuyerId } from '../design/types';

/** A group in the middle of a sentence: "creators", "business buyers". */
const CALLED: Record<BuyerId, string> = {
  students: 'students',
  everyday: 'everyday buyers',
  creators: 'creators',
  power: 'power users',
  business: 'business buyers',
};
export const called = (id: BuyerId) => CALLED[id];
