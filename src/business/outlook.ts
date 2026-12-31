import type { BuyerId, PhoneDesign } from '../design/types';
import { shopsOn } from './calendar';
import { between, luck } from './luck';
import { reachOf } from './market';
import { appealOf, bugPoints, priceFactor, valueAt } from './points';
import { type Fair, fairFor } from './price/fair';
import { hundredth, tenth, whole, within } from './rounding';
import { wantedInAll } from './sale/week';
import { gainOf, uneasiness } from './trials/claims';
import type { Business, CampaignId, Job, Range, ScoreParts } from './types';
import { pointsOf, verdictOn } from './verdict';
import { hiddenAtFirst, wearOf } from './work/bugCount';
import { shippedFault } from './work/faults';

/**
 * What can be known before the launch. Two things cannot: how many bugs are still hidden, and how
 * the people who buy the phone will talk about it. Every range in the game is made of these two,
 * so whatever narrows one of them is worth its price, and what really happens always lies inside.
 */

/** Buyers rate a phone up to this much better or worse than the reviewers do. */
const WORD = 0.3;
/** After buyers have been asked, this much is still open. */
const ASKED = 0.1;

/** What people really say about it, in tenths of a point. Settled by lot when the project begins. */
export const wordOf = ({ seed }: Pick<Business, 'seed'>, design: PhoneDesign, group: BuyerId) =>
  tenth(between(luck(seed, design.id, 'word', group), -3, 3) * 0.1);

/** What can be known of it: nothing, or what a sample of the group has said. */
export function wordKnown(job: Job): Range {
  const { business, design, project } = job;
  const group = design.aim;
  if (project.asked !== group) return { low: -WORD, middle: 0, high: WORD };
  const word = wordOf(business, design, group);
  // A sample is a sample: it may be a tenth out, but it never points outside what is possible.
  const heard = word + between(luck(business.seed, design.id, 'sample', group), -1, 1) * 0.1;
  const middle = tenth(within(heard, -(WORD - ASKED), WORD - ASKED));
  return { low: tenth(middle - ASKED), middle, high: tenth(middle + ASKED) };
}

/** Bugs that will be in the phone, going by what is known. `open` ones stay in it in a rush. */
function bugsAhead({ project, design }: Job): Range {
  const { rounds, bugs } = project;
  const { low, middle, high } = rounds ? bugs.guess : hiddenAtFirst(design);
  const known = bugs.open.length;
  return { low: low + known, middle: middle + known, high: high + known };
}

export interface Outlook {
  group: BuyerId;
  fair: Fair;
  /** What its features add to the phones that come back. */
  wear: number;
  /** Points of Reliability, for as many bugs as belong to each end of the score. */
  reliability: Range;
  /** The four parts at a price, with the bugs that are likely. */
  parts(price: number): ScoreParts;
  /** What the reviewers will give, at a price. */
  marks(price: number): Range;
  /** The same as the buyers will rate it, which decides how many of them buy. */
  rating(price: number): Range;
  /**
   * The forecast to show: the reviewers in the middle, and ends that hold both them and the
   * buyers. "6.6 to 7.6".
   */
  score(price: number): Range;
  /** People who will see it. */
  reach(campaign: CampaignId): number;
  /** Phones wanted in the first sixteen weeks. */
  demand(price: number, campaign: CampaignId): Range;
  /** Phones wanted over its whole life on the shelf: what an order can sell at most. */
  phones(price: number, campaign: CampaignId): Range;
}

const points = (n: number) => hundredth(within(n, 0, 10));

/**
 * What asking buyers does to the forecast: as it is without their answer, and with it. Until they have
 * been asked only the width of the second can be told. Where it lies is what they are paid to say.
 */
export function askingOf(job: Job): { before: Outlook; after: Outlook } {
  const { aim } = job.design;
  const wide = (by: number): Range => ({ low: -by, middle: 0, high: by });
  const answer = job.project.asked === aim ? wordKnown(job) : wide(ASKED);
  return { before: outlookOf(job, aim, wide(WORD)), after: outlookOf(job, aim, answer) };
}

const aimedAt = (job: Job, group: BuyerId): Job =>
  job.design.aim === group ? job : { ...job, design: { ...job.design, aim: group } };

/** Everything about a launch that does not change while a dial moves is worked out once here. */
export function outlookOf(
  job: Job,
  group: BuyerId = job.design.aim,
  word: Range = wordKnown(aimedAt(job, group)),
): Outlook {
  const { business, project, design } = job;
  const mine = aimedAt(job, group);
  const fair = fairFor(design, group);
  const bugs = bugsAhead(mine);
  const fixed = pointsOf(
    verdictOn({
      design,
      shop: shopsOn(design.year, { opened: business.opened, day: project.stops.launch }),
      group,
      price: fair.price,
      fair: fair.price,
      bugs: bugs.middle,
      rounds: Math.max(1, project.rounds),
      fault: shippedFault(project),
      fans: business.fans,
      mistrust: business.mistrust?.weight,
    }).parts,
  );
  const better = tenth(bugPoints(bugs.low) - bugPoints(bugs.middle));
  const worse = tenth(bugPoints(bugs.middle) - bugPoints(bugs.high));
  const { reliability } = fixed;
  const parts = (price: number): ScoreParts => ({ ...fixed, value: valueAt(price, fair.price) });
  const marks = (price: number): Range => {
    const { fit, value, reliability, design: looks } = parts(price);
    const middle = fit + value + reliability + looks;
    return { low: points(middle - worse), middle: points(middle), high: points(middle + better) };
  };
  const rating = (price: number): Range => {
    const { low, middle, high } = marks(price);
    return {
      low: points(low + word.low),
      middle: points(middle + word.middle),
      high: points(high + word.high),
    };
  };
  const score = (price: number): Range => {
    const [given, felt] = [marks(price), rating(price)];
    return {
      low: Math.min(given.low, felt.low),
      middle: given.middle,
      high: Math.max(given.high, felt.high),
    };
  };
  const reaches = new Map<CampaignId, number>();
  // What stands on the box brings more people, and one line that nobody has tried a longer low end.
  const [claimed, uneasy] = [1 + gainOf(design, group), uneasiness(design, project, business.seed)];
  const reach = (campaign: CampaignId) => {
    const people =
      reaches.get(campaign) ??
      whole(reachOf(business, group, design.year, campaign).total * claimed);
    reaches.set(campaign, people);
    return people;
  };
  const demand = (price: number, campaign: CampaignId): Range => {
    const { low, middle, high } = rating(price);
    const buyers = reach(campaign) * priceFactor(price, fair.price);
    const buy = (rated: number) => whole(buyers * appealOf(rated));
    return { low: whole(buy(low) * uneasy), middle: buy(middle), high: buy(high) };
  };
  return {
    group,
    fair,
    wear: wearOf(design),
    reliability: {
      low: hundredth(reliability - worse),
      middle: reliability,
      high: hundredth(reliability + better),
    },
    parts,
    marks,
    rating,
    score,
    reach,
    demand,
    phones(price, campaign) {
      const wanted = demand(price, campaign);
      const given = marks(price);
      const all = (at: keyof Range) => wantedInAll({ demand: wanted[at], score: given[at] });
      return { low: all('low'), middle: all('middle'), high: all('high') };
    },
  };
}
