import type { BudgetId, WayOut } from '../../../business';
import type { ObjectId } from '../../lab/objects';

/** What is tried on the first phone, one thing for each budget. */
export const CHECKS: Record<BudgetId, string> = {
  space: 'Every part has a place',
  thickness: 'The back closes',
  heat: 'It stays cool',
  hours: 'It lasts the day',
};
/** The same, once an answer has put it right. */
export const CURED: Record<BudgetId, string> = {
  space: 'It all fits',
  thickness: 'It closes',
  heat: 'Cool enough',
  hours: 'Long enough',
};
/** After the figure that is too large, or too small. */
export const AMISS: Record<BudgetId, string> = {
  space: 'too much inside',
  thickness: 'too thick',
  heat: 'too warm',
  hours: 'short of a day',
};
/** What gives way, as a small picture. */
export const GIVES: Record<WayOut['gives'], ObjectId> = {
  battery: 'power',
  body: 'thickness',
  size: 'drawing',
  speed: 'core',
  light: 'display',
  part: 'features',
  weight: 'weight',
  money: 'cash',
};

/** "The body of 12.9 mm" as the end of a sentence. */
export const kept = (what: string) => `Keeps ${what[0]!.toLowerCase()}${what.slice(1)}`;
