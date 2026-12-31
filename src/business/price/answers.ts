import { buyers } from '../../design/buyers';
import type { BuyerId } from '../../design/types';
import { figuresOf } from '../../design/worked';
import { shopsOn } from '../calendar';
import { opennessOf, reachOf, whyOpen } from '../market';
import { totalOf } from '../money';
import { type Outlook, outlookOf } from '../outlook';
import { cents } from '../rounding';
import { eachOf, newTally, playOut } from '../sale/week';
import type { CampaignId, Cents, Deal, Job, Range } from '../types';
import type { Fair } from './fair';
import { besides, type Neighbour, neighboursFor } from './rivals';

export const unitCostOf = ({ design }: Pick<Job, 'design'>): Cents =>
  cents(figuresOf(design).cost.total);
/** What the project has cost so far, before a single phone is made. */
export const spentSoFar = ({ project }: Pick<Job, 'project'>): Cents => -totalOf(project.sums);

/** What one price would bring. Everything is there at every step of the dial. */
export interface PriceAnswer {
  price: number;
  /** Above the fair price as a share of it, below zero when it is cheaper: 0.1 is a tenth more. */
  against: number;
  /** What the shops keep of it, and what is left for the company. */
  shops: Cents;
  received: Cents;
  /** Received less what the phone costs to make. Can be below zero. */
  margin: Cents;
  /** Phones whose margin pays back what was spent so far. Null when no number of them would. */
  breakEven: number | null;
  /** The same with storage, repairs and returns counted in: from here on it earns. */
  evenAt: number | null;
  score: Range;
  phones: Range;
  /** Money in less every cost, if exactly the phones that are wanted were ordered. */
  profit: Range;
  /** Fans won in the middle of the forecast, or lost when it is below zero. */
  fans: number;
}

/** The campaign that is counted with until one is chosen. */
export const LIKELY: CampaignId = 'medium';

/** The sale as it would go, for one end or the middle of the forecast. */
export function dealAt(
  outlook: Outlook,
  unitCost: Cents,
  price: number,
  campaign: CampaignId,
  at: keyof Range,
): Deal {
  return {
    price,
    unitCost,
    score: outlook.marks(price)[at],
    reliability: outlook.reliability[at],
    wear: outlook.wear,
    demand: outlook.demand(price, campaign)[at],
    ...(outlook.pace && { pace: outlook.pace }),
  };
}

/** Answers for any price. Make it once for a phone and a group, then call it at every step. */
export function answersFor(job: Job, outlook: Outlook = outlookOf(job), campaign = LIKELY) {
  const unitCost = unitCostOf(job);
  const spent = spentSoFar(job);
  return (price: number): PriceAnswer => {
    const { received, margin } = eachOf({ price, unitCost });
    const phones = outlook.phones(price, campaign);
    /** What the phones bring that are made for one end of the forecast, less what they cost. */
    const endAt = (at: keyof Range) =>
      playOut(dealAt(outlook, unitCost, price, campaign, at), newTally(phones[at]));
    const [low, middle, high] = [endAt('low'), endAt('middle'), endAt('high')];
    const left = {
      low: low.earned - phones.low * unitCost,
      middle: middle.earned - phones.middle * unitCost,
      high: high.earned - phones.high * unitCost,
    };
    return {
      price,
      against: price / outlook.fair.price - 1,
      shops: cents(price) - received,
      received,
      margin,
      breakEven: margin > 0 ? Math.ceil(spent / margin) : null,
      evenAt: left.middle > 0 ? Math.ceil((spent * phones.middle) / left.middle) : null,
      score: outlook.score(price),
      phones,
      profit: { low: left.low - spent, middle: left.middle - spent, high: left.high - spent },
      fans: middle.fans,
    };
  };
}

/** One of the five groups, as the price screen shows it. */
export interface GroupCard {
  id: BuyerId;
  /** Everybody in the group who buys a phone in sixteen weeks, and how many will see this one. */
  people: number;
  reach: number;
  /** Why a new brand is seen by more or fewer of them. Empty where nothing is out of the ordinary. */
  open: string;
  fair: Fair;
  /** The answer at the fair price. */
  atFair: PriceAnswer;
  /** The rivals on sale today, and the two whose Fit lies nearest below and above. */
  rivals: Neighbour[];
  below: Neighbour | undefined;
  above: Neighbour | undefined;
}
export function groupCards(job: Job): GroupCard[] {
  const { business, design } = job;
  const shop = shopsOn(design.year, business);
  return buyers.map(({ id }) => {
    const outlook = outlookOf(job, id);
    const rivals = neighboursFor(id, shop);
    return {
      id,
      people: reachOf(business, id, design.year, LIKELY).people,
      reach: outlook.reach(LIKELY),
      open: opennessOf(id, design.year) === 1 ? '' : whyOpen(id),
      fair: outlook.fair,
      atFair: answersFor(job, outlook)(outlook.fair.price),
      rivals,
      ...besides(rivals, outlook.fair.fit),
    };
  });
}

/** The ends of the price dial: from well below the fair price to where Value has long run out. */
export const priceDial = (fair: number) => ({
  min: Math.max(1, Math.round(fair * 0.6)),
  max: Math.round(fair * 1.6),
  step: 1,
});
/**
 * The price that is asked: the one that was set for these buyers, or the fair one. A price that
 * was set for others means nothing to them.
 */
export const priceNow = ({ project }: Pick<Job, 'project'>, { fair, group }: Outlook) =>
  project.price?.group === group ? project.price.dollars : fair.price;
