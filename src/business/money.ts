import { dateOn } from './calendar';
import { priceOf } from './level';
import type { Business, Cents, Money, PaymentKind, Period, Sums } from './types';

/** Payments that are kept one by one. Older ones live on in the sums of their month. */
const LATEST = 30;
/** Months that are kept apart. Before them, a year is one line, so the record stays small. */
const MONTHS = 12;

export const addSums = (a: Sums, b: Sums): Sums =>
  Object.entries(b).reduce<Sums>((sums, [kind, amount]) => {
    const of = kind as PaymentKind;
    if (!amount) return sums;
    return { ...sums, [of]: (sums[of] ?? 0) + amount };
  }, a);
export const totalOf = (sums: Sums): Cents =>
  Object.values(sums).reduce((total, amount) => total + amount, 0);

/** Months beyond the last twelve are added to the line of their year. */
function folded(periods: Period[]): Period[] {
  const months = periods.filter((p) => p.month);
  if (months.length <= MONTHS) return periods;
  const oldest = months[0]!;
  const rest = periods.filter((p) => p !== oldest);
  const year = rest.find((p) => p.year === oldest.year && !p.month);
  if (!year) {
    const line: Period = { year: oldest.year, sums: oldest.sums };
    return [...rest.filter((p) => !p.month), line, ...rest.filter((p) => p.month)];
  }
  return rest.map((p) => (p === year ? { ...p, sums: addSums(p.sums, oldest.sums) } : p));
}

/** Books payments on a day. The one way cash ever changes. */
export function book(
  { money, opened, day }: Pick<Business, 'money' | 'opened' | 'day'>,
  sums: Sums,
  design?: string,
): Money {
  const paid = Object.entries(sums).filter(([, amount]) => amount !== 0);
  if (!paid.length) return money;
  const { year, month } = dateOn(opened, day);
  const now = money.periods.findLast((p) => p.year === year && p.month === month);
  const periods = now
    ? money.periods.map((p) => (p === now ? { ...p, sums: addSums(p.sums, sums) } : p))
    : folded([...money.periods, { year, month, sums: addSums({}, sums) }]);
  const lines = paid.map(([kind, amount]) => ({
    day,
    kind: kind as PaymentKind,
    amount,
    ...(design && { design }),
  }));
  return {
    cash: money.cash + totalOf(sums),
    latest: [...lines, ...money.latest].slice(0, LATEST),
    periods,
  };
}

/** Pays something out of the project, so that it stands on the phone's own page as well. */
export function payFor(business: Business, sums: Sums): Business {
  const { project } = business;
  if (!project) return business;
  return {
    ...business,
    money: book(business, sums, project.design),
    project: { ...project, sums: addSums(project.sums, sums) },
  };
}

/** The most the bank lends. It steps in by itself, once cash is gone. */
export const creditOf = (year: number): Cents => priceOf('credit', year);
/** What is signed for and not paid yet: the campaign of an order, until its bill comes. */
export const promised = ({ project, day }: Pick<Business, 'project' | 'day'>): Cents =>
  project?.order && day < project.stops.campaign ? project.order.campaignCost : 0;
/** What can be spent today, the bank included and what is promised left out. Never below zero. */
export const spendable = (
  business: Pick<Business, 'money' | 'project' | 'day'>,
  year: number,
): Cents => Math.max(0, business.money.cash + creditOf(year) - promised(business));
/** What the bank is owed, 0 while there is cash. */
export const owed = ({ money }: Pick<Business, 'money'>): Cents => Math.max(0, -money.cash);
/** A month of the bank's money, as a share of what is owed. */
export const INTEREST = 0.01;
