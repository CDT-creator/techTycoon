import { valueAt } from '../points';
import { buyingShare } from '../price/temper';
import type { Cents, Place, Product } from '../types';
import type { Lesson } from './lessons';
import { eachOf, newTally, playOut, wantedInAll } from './week';

/** What asking them first would have told. */
const ASK = 'Asking them first tells where they stop, and the price can go there.';

/** A price beside what the buyers would have paid. The reviewers only know the fair one. */
export function priceLesson(product: Product): Lesson | null {
  const { price, fair, parts, worth = fair } = product;
  const place: Place = { at: 'price' };
  const off = (n: number) => Math.round((price / n - 1) * 100);
  const points = (3 - parts.value).toFixed(1);
  if (off(worth) >= 3)
    return {
      id: 'price',
      text: `They would have gone to $${worth}, and it asked $${price}.${off(fair) >= 3 ? ` The reviewers took off ${points} points as well.` : ''}`,
      cure: product.asked ? 'A dear price is paid for in buyers, and here you had been told.' : ASK,
      place,
      worth: priceWorth(product, worth),
    };
  if (off(fair) >= 3)
    return {
      id: 'price',
      text: `At $${price} it asked ${off(fair)}% more than the fair $${fair}. The buyers paid it, and the reviewers took off ${points} points.`,
      cure: 'It brought money now. The next phone pays for it, with less room in the shops.',
      place,
      worth: 0,
    };
  if (off(worth) <= -5)
    return {
      id: 'price',
      text: `It asked $${price}, and they would have gone to $${worth}.`,
      cure: product.asked ? 'You left them the difference. It won you fans, if nothing else.' : ASK,
      place,
      worth: Math.max(0, priceWorth(product, worth)),
    };
  return null;
}
/** What the same phones would have earned at what their buyers were ready to pay. */
function priceWorth(product: Product, price: number): Cents {
  const { group, fair, score, word, worth = fair, parts } = product;
  const now = { group, price: product.price, fair, worth, score, word };
  const then = { ...now, price, score: score - parts.value + valueAt(price, fair) };
  const more = buyingShare(then) / Math.max(0.01, buyingShare(now));
  const other = { ...product, price, score: then.score, demand: Math.round(product.demand * more) };
  const start = newTally(product.made);
  return Math.max(0, playOut(other, start).earned - playOut(product, start).earned);
}

/** A rival whose new phone came out beside this one. */
export function rivalLesson(product: Product): Lesson | null {
  const { pace, demand, score } = product;
  if (!pace) return null;
  const lost = wantedInAll({ demand, score }) - wantedInAll({ demand, score, pace });
  if (lost < demand * 0.06) return null;
  return {
    id: 'rival',
    text: `The new phone of a rival took ${lost.toLocaleString('en-GB')} buyers from it.`,
    cure: 'Its day stands in the calendar two months before. A launch well before it, or two months after, meets it less.',
    place: { at: 'order' },
    worth: lost * Math.max(0, eachOf(product).margin),
  };
}
