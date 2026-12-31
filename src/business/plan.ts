import { yearToday } from './calendar';
import { spendable } from './money';
import { type Outlook, outlookOf } from './outlook';
import { dealAt, priceNow, spentSoFar, unitCostOf } from './price/answers';
import { cents, whole } from './rounding';
import { eachOf, type Ending, evenAfter, newTally, playOut } from './sale/week';
import type { CampaignId, Cents, Job, Range } from './types';

/** What a campaign costs, as a share of the money the forecast expects. */
const RATE: Record<CampaignId, number> = { none: 0, small: 0.015, medium: 0.035, large: 0.065 };
export const campaigns: CampaignId[] = ['none', 'small', 'medium', 'large'];

/** Advertising is sold in round sums. */
const SUMS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
function roundSum(amount: Cents): Cents {
  const dollars = amount / 100;
  if (dollars < 100) return 0;
  const size = 10 ** Math.floor(Math.log10(dollars));
  const best = SUMS.reduce((a, b) =>
    Math.abs(b * size - dollars) < Math.abs(a * size - dollars) ? b : a,
  );
  return cents(Math.round(best * size));
}

/** One campaign, with what it is expected to do before a dollar has been spent. */
export interface CampaignCard {
  id: CampaignId;
  cost: Cents;
  /** Phones it adds in the middle of the forecast, and what they bring after what they cost. */
  adds: number;
  margin: Cents;
  phones: Range;
  /** Why it adds nothing, where it does not. */
  idle: string | null;
}

/** Everything about the plan that does not change with the size of the order. */
export interface Plan {
  outlook: Outlook;
  price: number;
  unitCost: Cents;
  /** One phone too many costs this, storage aside, and one too few loses that. */
  tooMany: Cents;
  tooFew: Cents;
  campaigns: Record<CampaignId, CampaignCard>;
  /** What the project has cost so far. */
  spent: Cents;
  /** What there is to spend, the bank included. */
  purse: Cents;
  cash: Cents;
}

/** A campaign brings no more people when there are no more, and no more buyers when too few would buy. */
const whyIdle = (outlook: Outlook, id: CampaignId) =>
  outlook.reach(id) === outlook.reach('none')
    ? 'As many see it already as one maker can ever reach.'
    : 'More people would look at it, and still nobody more would buy one.';

export function planOf(job: Job): Plan {
  const outlook = outlookOf(job);
  const price = priceNow(job, outlook);
  const unitCost = unitCostOf(job);
  const each = eachOf({ price, unitCost });
  const without = outlook.phones(price, 'none').middle;
  const cards = campaigns.map((id): [CampaignId, CampaignCard] => {
    const phones = outlook.phones(price, id);
    const adds = phones.middle - without;
    const cost = roundSum(phones.middle * each.received * RATE[id]);
    const idle = adds || id === 'none' ? null : whyIdle(outlook, id);
    return [id, { id, cost, adds, margin: adds * each.margin, phones, idle }];
  });
  return {
    outlook,
    price,
    unitCost,
    tooMany: unitCost - each.cleared,
    tooFew: Math.max(0, each.margin),
    campaigns: Object.fromEntries(cards) as Record<CampaignId, CampaignCard>,
    spent: spentSoFar(job),
    purse: spendable(job.business, yearToday(job.business)),
    cash: job.business.money.cash,
  };
}

/** A factory does not start its line for less. */
export const LEAST_ORDER = 1000;
/** The dial of the order moves in steps of so many phones. */
export const orderStep = (middle: number) => (middle >= 50_000 ? 500 : 100);
/** The order that suits the middle of the forecast, on the steps of the dial. */
export function suitingOrder({ campaigns: cards }: Plan, campaign: CampaignId): number {
  const { middle } = cards[campaign].phones;
  const step = orderStep(middle);
  return Math.max(LEAST_ORDER, Math.round(middle / step) * step);
}
/** The largest order there is money for. */
export const largestOrder = ({ purse, unitCost, campaigns: cards }: Plan, campaign: CampaignId) =>
  Math.max(0, Math.floor((purse - cards[campaign].cost) / unitCost));

export interface OrderEnd extends Ending {
  /** Money in less every cost of this phone. */
  profit: Cents;
}
/** What an order of this size means, whichever way the launch goes. */
export interface OrderAnswer {
  units: number;
  cost: Cents;
  /** Cash once the phones and the campaign are paid for. */
  cashAfter: Cents;
  /** The order as a share of the cash there is. Above a third it takes a longer press. */
  share: number;
  /**
   * Phones that pay back the order and every cost until launch day. Null when none would. Storage and
   * repairs still come on top.
   */
  payback: number | null;
  /** The same with those counted in, in the middle of the forecast. Null when this order never gets there. */
  evenAt: number | null;
  ends: Record<keyof Range, OrderEnd>;
  /** Why it cannot be signed, or null. */
  refused: string | null;
}

export function orderAt(plan: Plan, units: number, campaign: CampaignId): OrderAnswer {
  const { outlook, price, unitCost, spent, purse, cash } = plan;
  const { cost: loud } = plan.campaigns[campaign];
  const cost = units * unitCost;
  const all = cost + loud + spent;
  const { received } = eachOf({ price, unitCost });
  const endAt = (at: keyof Range): OrderEnd => {
    const end = playOut(dealAt(outlook, unitCost, price, campaign, at), newTally(units));
    return { ...end, profit: end.earned - all };
  };
  const ends = { low: endAt('low'), middle: endAt('middle'), high: endAt('high') };
  const likely = dealAt(outlook, unitCost, price, campaign, 'middle');
  return {
    units,
    cost,
    cashAfter: cash - cost - loud,
    share: cash > 0 ? cost / cash : 1,
    payback: received > 0 ? Math.ceil(all / received) : null,
    evenAt: ends.middle.profit < 0 ? null : evenAfter(likely, units, all),
    ends,
    refused:
      units < LEAST_ORDER
        ? `The factory starts its line for ${whole(LEAST_ORDER).toLocaleString('en-GB')} phones, and not for fewer.`
        : cost + loud > purse
          ? 'Neither the company nor the bank has that much.'
          : null,
  };
}
