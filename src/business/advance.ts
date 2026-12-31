import type { Shelves } from '../design/days';
import type { PhoneDesign } from '../design/types';
import { partsIn } from '../design/worked';
import { LAST_YEAR } from '../design/years';
import { isMonthEnd, isNewYear, shelvesToday, today, yearToday } from './calendar';
import { lessFans, monthlyOf } from './crew';
import { clear, jobOf } from './decide';
import { launch, payCampaign } from './launch';
import { priceOf } from './level';
import { addSums, book, creditOf, INTEREST, owed, payFor } from './money';
import { newsOn } from './news';
import { whole } from './rounding';
import { sellWeek, weeksFor } from './sale/week';
import { type Standing, standingOf } from './standing';
import { doubtedAfterWeek } from './trials/claims';
import type {
  Business,
  Cents,
  Happening,
  Milestone,
  Product,
  Showing,
  StopId,
  Sums,
} from './types';
import { firstRound } from './work/bugCount';
import { firstSample } from './work/sample';

/**
 * One day of a company. Everything in it happens in this order, and the order is a promise: the
 * same day played twice ends the same.
 *
 * 1. The date changes.
 * 2. A second order arrives, in the morning, so its phones can be sold the same week.
 * 3. A week of sales ends for every phone that was launched on this weekday. After its last week
 *    the sale closes and what is left is cleared. Before that somebody may doubt a claim on its box.
 * 4. The phone on the bench reaches a stop, its campaign is paid, or it is launched.
 * 5. On the last day of a month pay and rent go out, and then the bank takes its interest.
 * 6. On 1 January buyers want more and parts cost less, for as long as the catalogue has years.
 * 7. What has come into the shops today is told: a real first with a page that stops the clock, the
 *    rest on a quiet card. A concept whose last part it was can be built from now on.
 */
export interface Day {
  business: Business;
  happenings: Happening[];
}

/** What the clock waits for. Until it has been seen or answered, no day passes. */
export type Waiting =
  | { for: 'answer'; stop: StopId; design: string }
  | { for: 'eyes'; showing: Business['showing'][number] }
  | { for: 'money' };
export function waitingFor(business: Business): Waiting | null {
  const { showing, project } = business;
  if (showing[0]) return { for: 'eyes', showing: showing[0] };
  if (project?.waits) return { for: 'answer', stop: project.waits, design: project.design };
  return isStuck(business) ? { for: 'money' } : null;
}

/**
 * The bank gives no more and nothing in the shops could bring money in. Time would only add to
 * the debt, so it stands still, and the way on is a copy from before the order.
 */
export function isStuck({ money, products, project, opened, day }: Business): boolean {
  if (project?.order || products.some((p) => p.closed === null)) return false;
  return money.cash <= -creditOf(yearToday({ opened, day }));
}

/** Lets a day pass. While something waits, the same company comes back and nothing happens. */
export function advance(before: Business, designs: readonly PhoneDesign[]): Day {
  if (waitingFor(before)) return { business: before, happenings: [] };
  const happenings: Happening[] = [];
  const tell = (h: Happening) => happenings.push(h);
  let business: Business = { ...before, day: before.day + 1 };
  for (const { design } of before.products) business = shopDay(business, design, designs, tell);
  business = benchDay(business, designs, tell);
  if (isMonthEnd(business.opened, business.day)) business = monthEnd(business, tell);
  const { year } = today(business);
  if (isNewYear(business.opened, business.day) && year <= LAST_YEAR) {
    business = { ...business, showing: [...business.showing, { kind: 'year', year }] };
    tell({ kind: 'year', year, stops: true });
  }
  if (year <= LAST_YEAR) business = newsDay(business, designs, tell);
  if (owed(business) && !owed(before)) tell({ kind: 'bank', owed: owed(business), stops: true });
  if (isStuck(business)) tell({ kind: 'stuck', stops: true });
  return { business, happenings };
}

type Tell = (h: Happening) => void;

function shopDay(
  business: Business,
  id: string,
  designs: readonly PhoneDesign[],
  tell: Tell,
): Business {
  let product = business.products.find((p) => p.design === id)!;
  if (product.closed !== null) return business;
  const put = (next: Product, sums: Sums = {}): Business => ({
    ...business,
    money: book(business, sums, id),
    products: business.products.map((p) => (p === product ? next : p)),
  });
  const { coming } = product;
  if (coming?.arrives === business.day) {
    const { units } = coming;
    const tally = { ...product.tally, stock: product.tally.stock + units };
    const came = [...(product.came ?? []), coming];
    const filled = { ...product, coming: null, came, made: product.made + units, tally };
    business = put(filled);
    product = filled;
    tell({ kind: 'arrived', design: id, units, stops: false });
  }
  const age = business.day - product.launched;
  if (age === 0 || age % 7 !== 0) return business;
  const { tally, sums } = sellWeek(product, product.tally);
  const fans = tally.fans - product.tally.fans;
  business = {
    ...put({ ...product, tally, sums: addSums(product.sums, sums) }, sums),
    fans: Math.max(0, business.fans + fans),
  };
  const [week, stock] = [tally.weeks.length, tally.stock];
  tell({ kind: 'week', design: id, week, sold: tally.weeks.at(-1)!, stock, stops: false });
  if (week >= weeksFor(product.score)) {
    tell({ kind: 'closed', design: id, stops: true });
    return clear(business, id)!.business;
  }
  if (!stock && product.tally.stock) tell({ kind: 'soldOut', design: id, stops: true });
  const design = designs.find((d) => d.id === id);
  const doubted = design && doubtedAfterWeek({ ...product, tally }, design, business.seed);
  if (!doubted) return business;
  tell({ kind: 'claim', design: id, stops: true });
  return {
    ...business,
    products: business.products.map((p) =>
      p.design === id ? { ...p, claims: doubted.claims } : p,
    ),
    showing: [...business.showing, { kind: 'claim', design: id }],
  };
}

function benchDay(business: Business, designs: readonly PhoneDesign[], tell: Tell): Business {
  const job = jobOf(business, designs);
  if (!job) return business;
  const { project, design } = job;
  const { id } = design;
  const reached = (at: Milestone) => project.stops[at] === business.day;
  const stop = (at: StopId, next: Business = business): Business => {
    tell({ kind: 'stop', stop: at, design: id, stops: true });
    return { ...next, project: next.project && { ...next.project, waits: at } };
  };
  if (reached('prototype')) return stop('prototype');
  if (reached('lab')) {
    // Later rounds were paid for, and drawn, when they were asked for.
    if (project.rounds) return stop('lab');
    const tested = payFor(business, { test: -priceOf('test', project.year) });
    const bugs = firstRound(design, business.seed, project.trouble);
    return stop('lab', { ...tested, project: { ...tested.project!, rounds: 1, bugs } });
  }
  if (reached('sample')) {
    const tooled = payFor(business, { tooling: -priceOf('tooling', project.year) });
    const fault = firstSample(design, business);
    return stop('sample', { ...tooled, project: { ...tooled.project!, fault } });
  }
  if (reached('price')) return stop('price');
  if (reached('plan')) return stop('plan');
  if (reached('campaign')) return payCampaign(business);
  if (!reached('launch')) return business;
  tell({ kind: 'launch', design: id, stops: true });
  return launch(job) ?? business;
}

function monthEnd(business: Business, tell: Tell): Business {
  const { year, month } = today(business);
  const pay = monthlyOf(business).total;
  const after = { ...business, fans: lessFans(business), money: book(business, { pay: -pay }) };
  const interest: Cents = whole(owed(after) * INTEREST);
  const paid = pay + interest;
  tell({ kind: 'month', year, month, paid, stops: false });
  return { ...after, money: book(after, { interest: -interest }) };
}

function newsDay(business: Business, designs: readonly PhoneDesign[], tell: Tell): Business {
  const shops = shelvesToday(business);
  const { firsts, card } = newsOn(shops);
  for (const { key } of firsts) tell({ kind: 'first', part: key, stops: true });
  if (card) tell({ kind: 'arrivals', parts: card.arrivals.map((a) => a.key), stops: false });
  for (const design of designs)
    if (completedOn(design, shops) && mayFollow(standingOf(design, business)))
      tell({ kind: 'ready', design: design.id, stops: false });
  const pages = firsts.map(({ key }): Showing => ({ kind: 'first', part: key }));
  return pages.length ? { ...business, showing: [...business.showing, ...pages] } : business;
}
/** Whether the last part of a phone has come on this very day. */
function completedOn(design: PhoneDesign, { year, day }: Shelves): boolean {
  const last = partsIn(design).find(({ part }) => !part.key || !design.own?.includes(part.key));
  return !!last && last.part.year === year && last.part.on === day;
}
/** A signed phone that nobody has put on the bench is one that waited. */
const mayFollow = (standing: Standing) => standing === 'signed' || standing === 'ready';

const subjectOf = (showing: Showing) =>
  showing.kind === 'year' ? showing.year : showing.kind === 'first' ? showing.part : showing.design;
/**
 * What the player has just seen is done with, and the next thing or the clock goes on. The same company
 * comes back when something else is waiting by now: another tab may have gone ahead.
 */
export function seen(business: Business, shown: Showing): Business {
  const [now, ...later] = business.showing;
  const same = now?.kind === shown.kind && subjectOf(now) === subjectOf(shown);
  return same ? { ...business, showing: later } : business;
}
