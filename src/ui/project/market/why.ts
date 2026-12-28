import type { PriceAnswer } from '../../../business';
import { each, percent } from './say';

/**
 * Why a price brings what it brings: a line about it beside the fair one. `cheapest` is the answer at the
 * lower end of the dial.
 */
export function whyPrice(now: PriceAnswer, fair: PriceAnswer, cheapest: PriceAnswer): string {
  const { against, margin, phones } = now;
  const by = percent(Math.abs(against));
  if (margin <= 0) return 'Each phone costs more to make than it brings in.';
  if (by === '0%') return 'The fair price, so value gets all of its points.';
  const buyers = phones.middle / Math.max(1, fair.phones.middle) - 1;
  if (against > 0) {
    const lost = (fair.score.middle - now.score.middle).toFixed(1);
    return `${by} over the fair price: ${lost} off the score, and ${percent(-buyers)} fewer buyers.`;
  }
  if (phones.middle >= cheapest.phones.middle)
    return `${by} under the fair price. Going this low wins nobody new.`;
  const less = each(fair.received - now.received);
  return `${by} under the fair price: ${percent(buyers)} more buyers, at ${less} less a phone.`;
}
