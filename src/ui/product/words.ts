import {
  type Business,
  dateOn,
  dateText,
  type Product,
  pulseOf,
  type SaleWeek,
  shortDate,
  soldBy,
  weeksFor,
  weeksOf,
} from '../../business';
import { count } from './figures';

type Clock = Pick<Business, 'opened' | 'day'>;

export const dayOf = ({ opened }: Clock, day: number) => shortDate(dateOn(opened, day));
const inDays = (days: number) => (days === 1 ? 'tomorrow' : `in ${days} days`);

/** Where a sale stands, in the few words under the name: "Week 6 of 16". */
export function stateText(product: Product): string {
  const { closed, tally } = product;
  if (closed !== null) return 'Off the shelves';
  const all = weeksFor(product.score);
  return `Week ${Math.min(all, tally.weeks.length + 1)} of ${all}`;
}

/** Nearer to the forecast than this is on the forecast. */
const NEAR = 0.03;

/** How the buyers who came so far compare with the middle of the forecast: 0.12 is an eighth more. */
export function besideForecast(weeks: readonly SaleWeek[]): number {
  const past = weeks.filter((w) => w.over);
  const hoped = past.reduce((sum, w) => sum + w.forecast.middle, 0);
  return hoped ? past.reduce((sum, w) => sum + w.wanted, 0) / hoped - 1 : 0;
}
function againstForecast(by: number): string {
  if (Math.abs(by) < NEAR) return 'Right on the middle of the forecast';
  const share = `${Math.round(Math.abs(by) * 100)}%`;
  return `${share} ${by > 0 ? 'ahead of' : 'behind'} the middle of the forecast`;
}

/** The one line over the chart: what is going on, before any figure is read. */
export function salesLead(product: Product, clock: Clock): string {
  const { tally, closed, cleared, launched, coming } = product;
  const weeks = weeksOf(product);
  const done = tally.weeks.length;
  if (!done && closed === null)
    return `The first week is counted on ${dayOf(clock, launched + 7)}.`;
  const by = againstForecast(besideForecast(weeks));
  if (closed !== null)
    return closed < launched + 7 * weeks.length
      ? `${cleared ? 'Sold off' : 'Sold out, and closed'} after ${done} of ${weeks.length} weeks.`
      : `${by}.`;
  const empty = weeks.find((w) => w.over && w.stock === 0);
  if (!tally.stock && empty)
    return coming
      ? `Sold out in week ${empty.week}. ${count(coming.units)} more arrive ${inDays(coming.arrives - clock.day)}.`
      : `Sold out in week ${empty.week}. ${count(tally.missed)} buyers have found none.`;
  return `${by}.`;
}

/** Before the first week is counted there is only the forecast. After it the curve is known. */
export const isBlind = ({ closed, tally }: Product) => closed === null && !tally.weeks.length;

/** What a column of the chart stands for, in full. Also for those who cannot see it. */
export interface WeekWords {
  /** "Week 6", and "to 14 May" or "over in 4 days". */
  name: string;
  when: string;
  sold: string;
  /** "sold", or "wanted" where the shelf was empty. */
  about: string;
  forecast: string;
  stock: string;
  /** Anything else that happened in it. */
  note: string;
}
export function weekWords(week: SaleWeek, product: Product, clock: Clock): WeekWords {
  const { over, sold, wanted, stock, came, forecast } = week;
  const next = !over && week.week === product.tally.weeks.length + 1;
  const days = pulseOf(product, clock.day).days;
  const gone = product.closed !== null && !over;
  const blind = isBlind(product);
  return {
    name: `Week ${week.week}`,
    when: next && !gone ? `over ${inDays(days)}` : `to ${dayOf(clock, week.ends)}`,
    sold: blind ? 'nobody knows' : `${over || gone || !sold ? '' : 'about '}${count(sold)}`,
    about: 'sold',
    forecast: `${count(forecast.low)} to ${count(forecast.high)}`,
    stock: count(blind ? product.tally.stock : stock),
    note: [
      came > 0 && `${count(came)} more ${over ? 'arrived' : 'arrive'}`,
      !blind && wanted > sold && `${count(wanted - sold)} ${over ? 'found' : 'will find'} none`,
      over && product.claims?.doubted?.week === week.week && 'Somebody tried what the box says',
      gone && 'It was off the shelves by then',
    ]
      .filter(Boolean)
      .join('. '),
  };
}

/** The same for the whole sale, or for as much of it as is over. */
export function wholeWords(weeks: readonly SaleWeek[], product: Product): WeekWords {
  const { tally, closed, order, cleared } = product;
  const done = tally.weeks.length;
  const { low, high } = order.phones;
  const past = weeks.filter((w) => w.over);
  const hoped = (end: 'low' | 'high') => past.reduce((sum, w) => sum + w.forecast[end], 0);
  // The forecast of the order speaks of the whole shelf life, so that is what stands at its end.
  const [from, to] = done === weeks.length ? [low, high] : [hoped('low'), hoped('high')];
  return {
    name: done === 1 ? 'One week' : `All ${done} weeks`,
    when: closed === null ? 'so far' : 'in the shops',
    sold: count(soldBy(tally)),
    about: 'sold',
    forecast: `${count(from)} to ${count(to)}`,
    stock: count(closed === null ? tally.stock : cleared),
    note: tally.missed ? `${count(tally.missed)} found none` : '',
  };
}

/** What a week was like in one breath, for a screen reader. */
export const sayWeek = (w: WeekWords) =>
  `${w.name}, ${w.when}: ${w.sold} ${w.about}, forecast ${w.forecast}, ${w.stock} left${w.note && `. ${w.note}`}`;

/** "2 April to 23 July 2007, 16 weeks". */
export function spanText(product: Product, { opened }: Clock): string {
  const { launched, closed, tally } = product;
  const [from, to] = [dateOn(opened, launched), dateOn(opened, closed ?? launched)];
  const start = from.year === to.year ? shortDate(from) : dateText(from);
  const weeks = tally.weeks.length;
  return `${start} to ${dateText(to)}, ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
}

/** Sold against forecast in one sentence, for the end of a sale. */
export function resultText(product: Product): string {
  const { order, tally, closed, launched } = product;
  const { low, middle, high } = order.phones;
  const came = soldBy(tally) + tally.missed;
  const early = (closed ?? 0) < launched + 7 * weeksFor(product.score);
  if (early)
    return product.cleared
      ? 'The run was cut short, so nobody will ever know how good the forecast was.'
      : 'It sold out, and there was nothing left to wait for.';
  if (order.units > high * (1 + NEAR))
    return 'More were ordered than the best case of the forecast.';
  if (came < middle * (1 - NEAR))
    return came - low < middle - came
      ? 'Near the low end of what was hoped for.'
      : 'A little under the middle of the forecast.';
  if (came > middle * (1 + NEAR))
    return high - came < came - middle
      ? 'Near the high end of what was hoped for.'
      : 'A little over the middle of the forecast.';
  return 'Right in the middle of the forecast.';
}
