import type { Job, Outlook, PriceAnswer } from '../../../business';
import { measure } from '../../kit';
import { each, percent } from './say';

/** What stands out about these buyers and this phone, for the fair price itself. */
export function whyThey({ group, worth, willPay, unsure }: Outlook, { project }: Job): string {
  const { strong, beside } = worth;
  if (project.asked === group)
    return `They have said that they stop somewhere between $${measure(willPay.low)} and $${measure(willPay.high)}.`;
  if (beside && beside.price < willPay.high)
    return `${beside.design.name} does more for them at $${measure(beside.price)}. Few will go beyond that.`;
  if (strong) return `Nothing in the shops ${STRONG[strong]}. They would pay more for that.`;
  if (unsure.first)
    return 'Nobody knows your name, so they hold it against its rivals and no more.';
  return `They may stop at $${measure(willPay.low)}, or go to $${measure(willPay.high)}. Asking them tells.`;
}
const STRONG: Record<NonNullable<Outlook['worth']['strong']>, string> = {
  speed: 'is quicker',
  screen: 'has a better screen',
  camera: 'takes better pictures',
  battery: 'lasts longer',
  build: 'is better made',
  comfort: 'sits better in the hand',
  extras: 'can do more',
};

/**
 * Why a price brings what it brings: a line about it beside the fair one. `cheapest` is the answer at the
 * lower end of the dial.
 */
export function whyPrice(
  now: PriceAnswer,
  fair: PriceAnswer,
  cheapest: PriceAnswer,
  outlook: Outlook,
  job: Job,
): string {
  const { against, margin, phones } = now;
  const by = percent(Math.abs(against));
  if (margin <= 0) return 'Each phone costs more to make than it brings in.';
  if (by === '0%') return whyThey(outlook, job);
  const buyers = phones.middle / Math.max(1, fair.phones.middle) - 1;
  if (against > 0) {
    const lost = (fair.score.middle - now.score.middle).toFixed(1);
    const fewer =
      Math.round(-buyers * 100) > 0 ? `${percent(-buyers)} fewer buyers` : 'as many buyers';
    return `${by} over the fair price: ${lost} off the score, and ${fewer} as far as anybody knows.`;
  }
  if (phones.middle >= cheapest.phones.middle)
    return `${by} under the fair price. Going this low wins nobody new.`;
  const less = each(fair.received - now.received);
  return `${by} under the fair price: ${percent(buyers)} more buyers, at ${less} less a phone.`;
}
