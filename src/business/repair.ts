/**
 * Turns saved text back into a company with a calendar. A save can be old, cut short or edited by
 * hand. What cannot be read gets a value that hurts nobody, and a phone or a project that makes no
 * sense any more is left out, so that nothing on the screen can ever be impossible.
 */
import { buyers } from '../design/buyers';
import { isDay } from '../design/days';
import { parts } from '../design/shelves';
import { FIRST_YEAR, LAST_YEAR } from '../design/years';
import type { BuyerId, PhoneDesign } from '../design/types';
import { isBug } from './bugs';
import { campaigns } from './plan';
import { addSums, totalOf } from './money';
import { KINDS, unpacked } from './pack';
import { within } from './rounding';
import { weeksFor } from './sale/week';
import type {
  Business,
  CampaignId,
  Money,
  Order,
  Payment,
  PaymentKind,
  Period,
  Product,
  Project,
  Range,
  ScoreParts,
  Showing,
  StopId,
  Sums,
  Tally,
} from './types';
import { isFault } from './work/faults';
import { claimsIn, mistrustIn, trialsIn } from './trials/repair';
import { milestones } from './work/schedule';
import { isTrouble } from './work/troubles';

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const number = (v: unknown, usual: number, min = -Infinity, max = Infinity) =>
  isNumber(v) ? within(v, min, max) : usual;
const whole = (v: unknown, usual = 0, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Math.round(number(v, usual, min, max));
const words = (v: unknown, known: (id: string) => boolean) => [
  ...new Set(list(v).filter((id): id is string => typeof id === 'string' && known(id))),
];
const oneOf = <T>(v: unknown, all: readonly T[]): T | null =>
  all.includes(v as T) ? (v as T) : null;

const STOPS: StopId[] = ['prototype', 'lab', 'sample', 'price', 'plan'];
const GROUPS: BuyerId[] = buyers.map(({ id }) => id);

const sumsOf = (raw: unknown): Sums =>
  Object.fromEntries(
    Object.entries(isObject(raw) ? raw : {})
      .filter(([kind, n]) => KINDS.includes(kind as PaymentKind) && isNumber(n))
      .map(([kind, n]) => [kind, Math.round(n as number)]),
  );
function rangeOf(raw: unknown): Range {
  const { low, middle, high } = isObject(raw) ? raw : {};
  const at = number(middle, 0, 0);
  return {
    low: Math.min(at, number(low, at, 0)),
    middle: at,
    high: Math.max(at, number(high, at, 0)),
  };
}

function moneyOf(raw: unknown, opened: number): Money {
  const { cash, latest, periods } = isObject(raw) ? raw : {};
  const read = list(periods).flatMap((p): Period[] => {
    if (!isObject(p) || !isNumber(p.year)) return [];
    const month = whole(p.month, 0, 0, 12);
    return [{ year: Math.round(p.year), ...(month && { month }), sums: sumsOf(p.sums) }];
  });
  const booked = read.reduce((sum, p) => sum + totalOf(p.sums), 0);
  const held = whole(cash, booked, -Number.MAX_SAFE_INTEGER);
  // The labels always add up to the cash. What a damaged save has lost of them goes to the start.
  const [first = { year: opened, sums: {} }, ...rest] = read;
  const missing = held - booked;
  const mended = missing ? { ...first, sums: addSums(first.sums, { opening: missing }) } : first;
  return {
    cash: held,
    periods: [mended, ...rest],
    latest: list(latest).flatMap((p): Payment[] => {
      const kind = isObject(p) && oneOf(p.kind, KINDS);
      if (!kind || !isNumber(p.day) || !isNumber(p.amount)) return [];
      const design = typeof p.design === 'string' && { design: p.design };
      return [{ day: Math.round(p.day), kind, amount: Math.round(p.amount), ...design }];
    }),
  };
}

function orderOf(raw: unknown): Order | null {
  if (!isObject(raw) || !isNumber(raw.units) || !isNumber(raw.unitCost)) return null;
  return {
    day: whole(raw.day),
    units: whole(raw.units, 1, 1),
    unitCost: whole(raw.unitCost, 1, 1),
    campaign: oneOf<CampaignId>(raw.campaign, campaigns) ?? 'none',
    campaignCost: whole(raw.campaignCost),
    reach: whole(raw.reach),
    quiet: whole(raw.quiet, whole(raw.reach)),
    fans: whole(raw.fans),
    phones: rangeOf(raw.phones),
    score: rangeOf(raw.score),
  };
}

function projectOf(raw: unknown, day: number, designs: readonly PhoneDesign[]): Project | null {
  const design = isObject(raw) && designs.find((d) => d.id === raw.design);
  if (!isObject(raw) || !design || design.stage !== 'locked' || !isObject(raw.stops)) return null;
  const { stops } = raw;
  if (!milestones.every((m) => isNumber(stops[m]))) return null;
  const order = orderOf(raw.order);
  const bugs = isObject(raw.bugs) ? raw.bugs : {};
  const fault = isObject(raw.fault) ? raw.fault : null;
  const answer = oneOf(fault?.answer, ['open', 'fixed', 'shipped', 'changed', 'clean'] as const);
  const known = typeof fault?.id === 'string' && isFault(fault.id) ? fault.id : null;
  const price = isObject(raw.price) ? raw.price : null;
  const group = oneOf(price?.group, GROUPS);
  const project: Project = {
    design: design.id,
    year: design.year,
    began: whole(raw.began, day, 0, day),
    stops: Object.fromEntries(milestones.map((m) => [m, whole(stops[m])])) as Project['stops'],
    promised: whole(raw.promised, whole(stops.launch)),
    waits: oneOf(raw.waits, STOPS),
    ...(isTrouble(raw.trouble) && { trouble: raw.trouble }),
    rounds: whole(raw.rounds, 0, 0, 3),
    rushed: raw.rushed === true,
    bugs: {
      open: words(bugs.open, isBug),
      hidden: words(bugs.hidden, isBug),
      mended: whole(bugs.mended),
      guess: rangeOf(bugs.guess),
    },
    fault: known && answer ? { id: known, answer } : fault ? { id: '', answer: 'clean' } : null,
    asked: oneOf(raw.asked, GROUPS),
    price:
      group && isNumber(price?.dollars) ? { group, dollars: whole(price.dollars, 1, 1) } : null,
    order,
    ...trialsIn(raw.trials),
    sums: sumsOf(raw.sums),
  };
  return onTime(project, day);
}

/** A project never stands on a day it should have passed, and never waits for what is answered. */
function onTime(project: Project, day: number): Project | null {
  const { stops, order, waits } = project;
  if (order) {
    const launch = Math.max(stops.launch, day + 1);
    return { ...project, waits: null, stops: { ...stops, launch } };
  }
  if (waits) return project;
  const missed = STOPS.findLast((stop) => stops[stop] <= day);
  const asked: Record<StopId, boolean> = {
    prototype: true,
    lab: project.rounds > 0,
    sample: project.fault !== null,
    price: true,
    plan: false,
  };
  return missed && !asked[missed] ? { ...project, waits: missed } : project;
}

/** Shares of the weeks that rivals left. Weeks that cannot be read were left whole. */
function paceIn(raw: unknown): Pick<Product, 'pace'> {
  const pace = list(raw).map((share) => number(share, 1, 0, 1));
  return pace.length ? { pace } : {};
}

function productOf(saved: unknown, day: number, designs: readonly PhoneDesign[]): Product | null {
  const raw = unpacked(saved);
  const design = isObject(raw) && designs.find((d) => d.id === raw.design);
  const order = isObject(raw) && orderOf(raw.order);
  if (!isObject(raw) || !design || !order || !isNumber(raw.launched) || !isNumber(raw.price))
    return null;
  const marks = isObject(raw.parts) ? raw.parts : {};
  const tally = isObject(raw.tally) ? raw.tally : {};
  const score = number(raw.score, 0, 0, 10);
  const weeks = list(tally.weeks)
    .filter(isNumber)
    .map((n) => whole(n))
    .slice(0, weeksFor(score));
  const coming = isObject(raw.coming) ? raw.coming : null;
  const scoreParts: ScoreParts = {
    fit: number(marks.fit, 0, 0, 4),
    value: number(marks.value, 0, 0, 3),
    reliability: number(marks.reliability, 0, 0, 2),
    design: number(marks.design, 0, 0, 1),
  };
  const sold: Tally = {
    weeks,
    stock: whole(tally.stock),
    missed: whole(tally.missed),
    returned: whole(tally.returned),
    repaired: whole(tally.repaired),
    fans: whole(tally.fans, 0, -1e9),
  };
  const all = weeks.reduce((sum, n) => sum + n, 0);
  const cleared = whole(raw.cleared);
  const came = list(raw.came).flatMap((r) =>
    isObject(r) && isNumber(r.units) && isNumber(r.arrives)
      ? [{ units: whole(r.units, 1, 1), arrives: whole(r.arrives, day, 0, day) }]
      : [],
  );
  return {
    design: design.id,
    year: design.year,
    ...(isDay(raw.day) && { day: raw.day }),
    launched: whole(raw.launched, day, 0, day),
    group: oneOf(raw.group, GROUPS) ?? design.aim,
    price: whole(raw.price, 1, 1),
    fair: whole(raw.fair, whole(raw.price, 1, 1), 1),
    unitCost: order.unitCost,
    parts: scoreParts,
    score,
    reliability: number(raw.reliability, scoreParts.reliability, 0, 2),
    word: number(raw.word, 0, -1, 1),
    ...(isNumber(raw.worth) && { worth: whole(raw.worth, 1, 1) }),
    ...paceIn(raw.pace),
    wear: number(raw.wear, 0, -1, 1),
    demand: whole(raw.demand),
    rounds: whole(raw.rounds, 1, 0, 3),
    bugs: words(raw.bugs, isBug),
    fault: typeof raw.fault === 'string' && isFault(raw.fault) ? raw.fault : null,
    asked: raw.asked === true,
    ...claimsIn(raw),
    order,
    tally: sold,
    // Phones are never sold or cleared that were not made.
    made: all + sold.stock + cleared,
    coming:
      coming && isNumber(coming.units) && isNumber(coming.arrives)
        ? { units: whole(coming.units, 1, 1), arrives: Math.max(day + 1, whole(coming.arrives)) }
        : null,
    ...(came.length > 0 && { came }),
    closed: isNumber(raw.closed) ? whole(raw.closed, day, 0, day) : null,
    cleared,
    sums: sumsOf(raw.sums),
  };
}

/** The company out of a save. Undefined when there is no calendar in it: then it has not opened yet. */
export function repairBusiness(
  raw: unknown,
  designs: readonly PhoneDesign[],
): Business | undefined {
  if (!isObject(raw) || !isNumber(raw.opened) || !isNumber(raw.day)) return undefined;
  const opened = whole(raw.opened, FIRST_YEAR, FIRST_YEAR, LAST_YEAR);
  const day = whole(raw.day, 0, 0, 100_000);
  const products = list(raw.products)
    .map((p) => productOf(p, day, designs))
    .filter((p) => p !== null)
    .filter((p, i, all) => all.findIndex((o) => o.design === p.design) === i);
  const project = projectOf(raw.project, day, designs);
  const showing = list(raw.showing).flatMap((s): Showing[] => {
    if (!isObject(s)) return [];
    if (s.kind === 'year' && isNumber(s.year)) return [{ kind: 'year', year: Math.round(s.year) }];
    if (s.kind === 'first' && typeof s.part === 'string' && parts.has(s.part))
      return [{ kind: 'first', part: s.part }];
    const kind = oneOf(s.kind, ['launch', 'closed', 'claim'] as const);
    const product = products.find((p) => p.design === s.design);
    // A doubt that was answered, or that got lost, would hold the clock for ever.
    if (!product || (kind === 'claim' && product.claims?.doubted?.reply !== null)) return [];
    return kind ? [{ kind, design: product.design }] : [];
  });
  return {
    opened,
    day,
    seed: whole(raw.seed, 1, 0, 2 ** 32),
    speed: oneOf(raw.speed, [1, 2, 4] as const) ?? 1,
    money: moneyOf(raw.money, opened),
    fans: whole(raw.fans),
    lastScore: isNumber(raw.lastScore) ? within(raw.lastScore, 0, 10) : null,
    project: project && products.some((p) => p.design === project.design) ? null : project,
    products,
    showing,
    ...(isTrouble(raw.trouble) && { trouble: raw.trouble }),
    ...mistrustIn(raw.mistrust),
  };
}
