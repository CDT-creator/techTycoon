import { yearToday } from './calendar';
import { priceOf } from './level';
import { whole } from './rounding';
import { soldBy } from './sale/week';
import type { Business, Cents } from './types';

/** People go on ringing about a phone for two years after it came out. */
const RINGS = 730;
/** The garage looks after its first model by itself, and after so many phones. */
const BY_ITSELF = { models: 1, phones: 15_000 };
/** Every further model takes one person: its spare parts, its updates, its letters. So do so many further phones. */
const EACH_CARES_FOR = 10_000;

/** What a month costs, whatever is sold in it: the garage and its four people, and those who came since. */
export interface Monthly {
  total: Cents;
  /** What the garage alone costs. */
  garage: Cents;
  /** People hired since, and what they cost with their chairs. */
  hired: number;
  crew: Cents;
  /** Models and phones of the last two years that somebody may ring about. */
  models: number;
  phones: number;
}
export function monthlyOf(business: Pick<Business, 'opened' | 'day' | 'products'>): Monthly {
  const { day, products } = business;
  const year = yearToday(business);
  const rung = products.filter((p) => day - p.launched < RINGS);
  const phones = rung.reduce((sum, p) => sum + soldBy(p.tally), 0);
  const hired =
    Math.max(0, rung.length - BY_ITSELF.models) +
    Math.max(0, Math.ceil((phones - BY_ITSELF.phones) / EACH_CARES_FOR));
  const garage = priceOf('pay', year);
  const crew = hired * priceOf('hire', year);
  return { total: garage + crew, garage, hired, crew, models: rung.length, phones };
}

/** What one more model costs a month, for two years after it comes out. The garage looks after the first by itself. */
export const nextModelCosts = (business: Pick<Business, 'opened' | 'day' | 'products'>): Cents =>
  monthlyOf(business).models < BY_ITSELF.models ? 0 : priceOf('hire', yearToday(business));

/** Of the fans who have had their phone for a while, a few move on every month. */
const MOVE_ON = 0.02;
/** The fans that are left when a month is over. Whoever has just bought a phone stays. */
export function lessFans({ fans, products }: Pick<Business, 'fans' | 'products'>): number {
  const fresh = products
    .filter((p) => p.closed === null)
    .reduce((sum, p) => sum + Math.max(0, p.tally.fans), 0);
  return fans - whole(Math.max(0, fans - fresh) * MOVE_ON);
}
