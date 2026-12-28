import { type Arrival, type Business, freedomOf, shelvesToday, yearToday } from '../../../business';
import { buyers } from '../../../design/buyers';
import type { ScoreId } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { scoreNames } from '../../device/phones';
import { called, capital, fitFor } from '../../lab/sheet/people';
import { signed } from '../../kit';
import { blankPhone } from '../blank';
import { fitted } from './fitted';

/** What something new would do to a phone, by the same rules as the lab. */
export interface Meaning {
  /** "in Model Two", or in a middling phone of the day for whoever has none yet. */
  where: string;
  /** What changes in it. Without `was` it is only the difference that counts. */
  lines: { label: string; was?: string; now: string }[];
  /** Who would like the phone better for it, and who would not, in a sentence. */
  says: string;
}

/** A change of a score that is worth a word, out of a hundred. */
const TELLS = 3;
/** The same for how well a phone suits somebody, out of four. */
const FELT = 0.05;

/** The phone to try it in: the last one that can still be changed, if it is of this year. */
export function ownPhone(designs: readonly PhoneDesign[], business: Business) {
  return designs
    .filter(
      (d) =>
        d.year === yearToday(business) && d.stage === 'draft' && freedomOf(d, business) === 'all',
    )
    .toSorted((a, b) => b.updatedAt - a.updatedAt)[0];
}

export function meaningOf(
  arrival: Arrival,
  designs: readonly PhoneDesign[],
  business: Business,
): Meaning | null {
  const { year, day } = shelvesToday(business);
  const own = ownPhone(designs, business);
  const phone: PhoneDesign = own ? { ...own, day } : blankPhone(year, day);
  const tried = fitted(phone, arrival.key);
  if (!tried) return null;
  const { before, design: after } = tried;
  const [was, now] = [figuresOf(before), figuresOf(after)];
  const scores = (Object.keys(was.scores) as ScoreId[])
    .map((id) => ({ id, was: was.scores[id].value, now: now.scores[id].value }))
    .filter((s) => Math.abs(s.now - s.was) >= TELLS)
    .toSorted((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was))
    .slice(0, 2);
  const cost = now.cost.total - was.cost.total;
  return {
    where: own ? `in ${own.name}` : 'in a middling phone',
    lines: [
      ...scores.map((s) => ({
        label: scoreNames[s.id],
        was: String(Math.round(s.was)),
        now: String(Math.round(s.now)),
      })),
      { label: 'To make one', now: signed(cost, (n) => `$${n.toFixed(2)}`) },
    ],
    says: whoCares(before, after),
  };
}

function whoCares(before: PhoneDesign, after: PhoneDesign): string {
  const moods = buyers
    .map(({ id }) => ({ id, by: fitFor(after, id).exact - fitFor(before, id).exact }))
    .toSorted((a, b) => b.by - a.by);
  const [most, least] = [moods[0]!, moods.at(-1)!];
  const pleased = most.by > FELT ? `${capital(called(most.id))} would like it best` : '';
  const cross = least.by < -FELT ? `${called(least.id)} would rather do without` : '';
  if (pleased && cross) return `${pleased}, and ${cross}.`;
  if (pleased) return `${pleased}.`;
  if (cross) return `Nobody would thank you yet, and ${cross}.`;
  return 'Nobody would buy a phone for it alone. Being early is another matter.';
}
