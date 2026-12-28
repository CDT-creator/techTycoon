import {
  answersFor,
  type CampaignId,
  type Cents,
  type Job,
  type Outlook,
  outlookOf,
  type PriceAnswer,
  priceDial,
  priceNow,
  spentSoFar,
  unitCostOf,
} from '../../../business';
import type { BuyerId } from '../../../design/types';

/**
 * No campaign is counted with before one has been chosen. So the profit on the price screen is what the
 * launch plan begins with, and what a campaign adds there comes on top.
 */
const QUIET: CampaignId = 'none';

/** A phone and the people it is for: all the price screen has to ask. */
export interface Offer {
  job: Job;
  group: BuyerId;
  outlook: Outlook;
  fair: number;
  /** The price that is set for these people, or the fair one. */
  price: number;
  dial: { min: number; max: number };
  unitCost: Cents;
  spent: Cents;
  /** People who will see it without a campaign. */
  seen: number;
  answer(price: number): PriceAnswer;
}

export function offerFor(job: Job, group: BuyerId, outlook = outlookOf(job, group)): Offer {
  const fair = outlook.fair.price;
  return {
    job,
    group,
    outlook,
    fair,
    price: priceNow(job, outlook),
    dial: priceDial(fair),
    unitCost: unitCostOf(job),
    spent: spentSoFar(job),
    seen: outlook.reach(QUIET),
    answer: answersFor(job, outlook, QUIET),
  };
}
