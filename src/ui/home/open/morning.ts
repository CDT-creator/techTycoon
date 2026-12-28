import { priceOf, waitsFor } from '../../../business';
import { peopleIn } from '../../../design/buyers';
import { FIRST_DAY } from '../../../design/days';
import { rivalsOn } from '../../../design/shops';
import type { PhoneDesign } from '../../../design/types';
import { FIRST_YEAR } from '../../../design/years';
import { figuresOf } from '../../design/figures';
import { dollars } from '../../project/costs';
import type { ObjectId } from '../../lab/objects';
import { blankPhone } from '../blank';

export interface Fact {
  picture: ObjectId;
  value: string;
  label: string;
}

/** What a company finds on the morning it opens. */
export function morningOf(year: number): Fact[] {
  const phone = figuresOf(blankPhone(year, FIRST_DAY)).cost.total;
  const rivals = rivalsOn({ year, day: FIRST_DAY }).length;
  const buyers = Math.round(peopleIn(year) / 100_000) / 10;
  return [
    { picture: 'cash', value: dollars(priceOf('start', year)), label: 'to begin with' },
    { picture: 'calendar', value: dollars(priceOf('pay', year)), label: 'pay and rent a month' },
    { picture: 'cost', value: dollars(Math.round(phone) * 100), label: 'to make a middling phone' },
    { picture: 'rival', value: `${rivals} rivals`, label: `and ${buyers}m buyers a season` },
  ];
}

/** What a year means for whoever opens in it, in a sentence. */
export const saysOf = (year: number): string =>
  year === FIRST_YEAR
    ? 'From the beginning. Few parts, few rivals, and nobody quite knows yet what a phone should look like.'
    : 'Dearer parts and fuller shops than in 2007, and a larger purse to match. What is out that morning is what you build with.';

/** What becomes of phones that were drawn before the company had a calendar. All of them are kept. */
export function keptPhones(designs: readonly PhoneDesign[], year: number): string {
  if (!designs.length) return '';
  const waiting = designs.filter((d) => waitsFor(d, { opened: year, day: 0 }).length).length;
  const [all, one] = [designs.length, designs.length === 1];
  const come = one ? `${designs[0]!.name} comes with you` : `Your ${all} phones come with you`;
  if (!waiting) return `${come}, and everything in ${one ? 'it' : 'them'} is on sale that morning.`;
  const until = 'until the last of its parts goes on sale';
  if (one) return `${come}. It waits on the shelf as a concept ${until}.`;
  if (waiting === all) return `${come}. Each waits on the shelf as a concept ${until}.`;
  return `${come}. ${waiting === 1 ? 'One waits' : `${waiting} wait`} on the shelf as ${
    waiting === 1 ? `a concept ${until}` : 'concepts until the last of their parts goes on sale'
  }.`;
}
