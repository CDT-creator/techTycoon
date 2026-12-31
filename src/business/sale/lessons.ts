import type { PhoneDesign } from '../../design/types';
import type { Cents, Place, Product } from '../types';
import { cureFor } from '../verdict/cures';
import { SCORE_WORD } from '../verdict/places';
import { verdictOn } from '../verdict';
import { called } from '../words';
import { fitFor } from '../../design/suits';
import { eachOf, playOut, newTally, soldBy } from './week';
import { faultName, faultPlace } from '../work/faults';
import { totalOf } from '../money';
import { claimLine } from '../trials/claims/kinds';
import { replayed } from '../trials/claims/result';
import { LEAST_REORDER, REORDER_DAYS } from '../decide';
import { LEAST_ORDER } from '../plan';
import { aheadOf, weeksOf } from './ahead';
import { campaignResult } from './page';

/** Something to do better next time, out of the figures of a launch that is over. */
export interface Lesson {
  id: 'stock' | 'fit' | 'price' | 'bugs' | 'fault' | 'box' | 'claim' | 'campaign' | 'good';
  /** What happened, with its number. */
  text: string;
  /** What to do about it. */
  cure: string;
  place: Place;
  /** What it cost, as near as it can be told, so that the dearest lesson comes first. */
  worth: Cents;
}

const count = (n: number) => Math.round(n).toLocaleString('en-GB');
const dollars = (cents: Cents) => `$${count(Math.abs(cents) / 100)}`;
/** What a cure adds to the cost of a phone, however little that is. */
const eachText = (cost: Cents) =>
  cost < 0.5
    ? 'no more money'
    : cost < 100
      ? `${count(cost)} ${count(cost) === '1' ? 'cent' : 'cents'} a phone`
      : `${dollars(cost)} a phone`;
/** Fewer phones than this are nobody's fault. */
const NEAR = 0.04;

/** What a different score would have earned with the same order, by the same rules. */
function worthOf(product: Product, points: number): Cents {
  const { made, score } = product;
  const slope = 0.17;
  const more = { ...product, demand: product.demand * (1 + slope * points) };
  const start = newTally(made);
  return Math.max(0, playOut(more, start).earned - playOut({ ...product, score }, start).earned);
}

/** What a second order signed after the first week would have added, and how large it would have been. */
function secondOrder(product: Product): { units: number; gain: Cents } {
  const first = replayed({ ...product, made: product.order.units, coming: null });
  const without = aheadOf(first);
  const units = Math.max(LEAST_REORDER, Math.round(without.missed / 100) * 100);
  const arrives = product.launched + 7 + REORDER_DAYS;
  const cost = units * eachOf(product).reordered;
  return { units, gain: aheadOf(first, { units, arrives }).profit - cost - without.profit };
}

function leftOverLesson(product: Product): Lesson {
  const { made, cleared, tally, order, came } = product;
  const cost = cleared * (product.unitCost - eachOf(product).cleared);
  const { middle } = order.phones;
  return {
    id: 'stock',
    text: `Ordered ${count(made)}, sold ${count(soldBy(tally))}. The ${count(cleared)} left over cost ${dollars(cost)} after they were sold off.`,
    cure:
      order.units <= LEAST_ORDER && !came?.length
        ? `The factory makes no fewer than ${count(LEAST_ORDER)}. It takes a phone, or buyers, for whom that is not too many.`
        : order.units > middle * 1.05
          ? `The middle of the forecast was ${count(middle)}. A smaller order would have cost less.`
          : came?.length
            ? 'The second order was larger than the weeks that were left for it.'
            : 'It was a fair bet that went the wrong way. Asking buyers first makes the forecast narrower.',
    place: { at: 'order' },
    worth: cost,
  };
}

function soldOutLesson(product: Product): Lesson {
  const { tally, came, launched } = product;
  const worth = tally.missed * eachOf(product).margin;
  const empty = weeksOf(product).find((w) => w.wanted > w.sold)!;
  const second = secondOrder(product);
  const late = came?.[0] && Math.ceil((came[0].arrives - launched) / 7);
  return {
    id: 'stock',
    text: `It sold out in week ${empty.week}. ${count(tally.missed)} buyers found an empty shelf, worth ${dollars(worth)}.`,
    cure: late
      ? `The second order was there in week ${late}. A larger first one would have kept more of them.`
      : second.gain > 0
        ? `A second order of ${count(second.units)}, signed after the first week, would have brought ${dollars(second.gain)} more.`
        : `A second order would have cost more than it brought: it takes ${REORDER_DAYS} days, and at least ${count(LEAST_REORDER)} phones. A larger first one is the cure.`,
    place: { at: 'order' },
    worth,
  };
}

function stockLesson(product: Product): Lesson | null {
  const { made, cleared, tally } = product;
  if (cleared > made * NEAR) return leftOverLesson(product);
  // Whoever finds none of a phone that loses money on each has cost nothing.
  const missed = tally.missed > made * NEAR && eachOf(product).margin > 0;
  return missed ? soldOutLesson(product) : null;
}

function fitLesson(product: Product, design: PhoneDesign): Lesson | null {
  const fit = fitFor(design, product.group);
  const worst = fit.lines.reduce((a, b) => (b.effect < a.effect ? b : a));
  if (worst.effect > -0.08) return null;
  const cure = cureFor(design, product.group, worst.score);
  const people = called(product.group);
  return {
    id: 'fit',
    text: `${people.replace(/^./, (c) => c.toUpperCase())} gave ${SCORE_WORD[worst.score]} ${worst.ours} and had asked for ${worst.wanted}. That took ${Math.abs(worst.effect).toFixed(2)} off a Fit of ${fit.value.toFixed(1)}.`,
    cure: cure
      ? `${cure.what} would have given back ${cure.gain.toFixed(2)}, for ${eachText(cure.cost)}.`
      : 'Nothing on sale that year would have cured it alone. It takes another phone, or other buyers.',
    place: cure?.place ?? { at: 'lab', bench: 'core' },
    worth: worthOf(product, Math.abs(worst.effect)),
  };
}

function priceLesson(product: Product): Lesson | null {
  const { price, fair, parts } = product;
  const by = Math.round((price / fair - 1) * 100);
  if (Math.abs(by) < 3) return null;
  const place: Place = { at: 'price' };
  if (by > 0)
    return {
      id: 'price',
      text: `At $${price} it asked ${by}% more than the fair $${fair}. That cost ${(3 - parts.value).toFixed(1)} points, and buyers besides.`,
      cure: 'A dear price is paid for twice: in the score, and at the till.',
      place,
      worth: worthOf(product, 3 - parts.value),
    };
  const given = soldBy(product.tally) * (fair - price) * 80;
  return {
    id: 'price',
    text: `At $${price} it asked ${-by}% less than the fair $${fair}. The reviewers give nothing for that.`,
    cure: `A low price finds more buyers, each for less.${given >= 100_00 ? ` Here it gave away up to ${dollars(given)}.` : ''}`,
    place,
    worth: Math.round(given / 3),
  };
}

function bugLesson(product: Product): Lesson | null {
  const left = product.bugs.length;
  if (left < 3) return null;
  const again = product.rounds < 3;
  return {
    id: 'bugs',
    text: `It went out with ${left} bugs after ${product.rounds === 1 ? 'one round' : `${product.rounds} rounds`} in the lab.`,
    cure: again
      ? 'Another round finds about half of them, for eight days and one more bill.'
      : 'It had many new parts and many features. Fewer of either bring fewer bugs.',
    place: { at: 'tests' },
    worth: worthOf(product, 0.1 * Math.floor(left / 2) + 0.2),
  };
}

function faultLesson({ fault, ...product }: Product): Lesson | null {
  if (!fault) return null;
  return {
    id: 'fault',
    text: `It was shipped with ${faultName(fault)}, and the reviewers found it.`,
    cure: 'Mending the line takes six days. The cause can also be designed away.',
    place: faultPlace(fault),
    worth: worthOf({ ...product, fault }, 0.2),
  };
}

function boxLesson(product: Product, design: PhoneDesign): Lesson | null {
  const { lines } = verdictOn({
    design,
    shop: { year: product.year, day: product.day },
    group: product.group,
    price: product.price,
    fair: product.fair,
    bugs: product.bugs.length,
    rounds: product.rounds,
    fault: product.fault,
    fans: product.order.fans,
    mistrust: product.mistrust,
  }).parts.design;
  const poor = lines.find((l) => l.place?.at === 'box' && l.effect <= 0);
  if (!poor) return null;
  return {
    id: 'box',
    text: poor.text,
    cure: 'The box is worth up to 0.3 of the score, and it can be changed until the order.',
    place: { at: 'box' },
    worth: worthOf(product, 0.1),
  };
}

/** A box that promised too much. The seed is not needed: what was printed and what was said is on the page. */
function claimLesson(product: Product, design: PhoneDesign): Lesson | null {
  const doubted = product.claims?.doubted;
  const claim = doubted && product.claims!.printed.find((c) => c.kind === doubted.kind);
  if (!claim || !product.hurt || product.hurt.keep >= 1) return null;
  const { hurt: _hurt, ...calm } = product;
  const cost =
    aheadOf(replayed(calm)).profit - aheadOf(replayed(product)).profit - (product.sums.sorry ?? 0);
  return {
    id: 'claim',
    text: `The box said “${claimLine(claim, design)}”, and somebody tried it${doubted.week ? ` in week ${doubted.week}` : ' on launch day'}. That cost ${dollars(cost)}.`,
    cure:
      claim.proof === 'proved'
        ? 'It had been seen to hold. Saying so on the first day is cheaper than silence.'
        : claim.proof === 'untrue'
          ? 'You had seen it do less before you printed that. The figure you had seen would have cost nothing.'
          : 'Nobody had tried it before it was printed. One prototype on the rig costs less than that.',
    place: { at: 'box' },
    worth: cost,
  };
}

function campaignLesson(product: Product): Lesson | null {
  const result = campaignResult(product);
  if (!result || result.margin >= result.cost) return null;
  const { cost, adds, margin } = result;
  const smallest = adds === 0 || product.order.campaign === 'small';
  return {
    id: 'campaign',
    text:
      adds === 0
        ? `The campaign cost ${dollars(cost)} and sold no phone that would have stayed on the shelf without it.`
        : `The campaign cost ${dollars(cost)} and sold ${count(adds)} more phones, ${margin > 0 ? `worth ${dollars(margin)}` : 'each of them for less than it had cost'}.`,
    cure: `A campaign multiplies what is there. ${smallest ? 'Here the shops alone would have done.' : 'A smaller one would have cost less.'}`,
    place: { at: 'order' },
    worth: cost - margin,
  };
}

/** Three to five lessons are what anybody remembers. */
const MOST = 4;

/** What a finished sale has to teach, the dearest lesson first. There is always one. */
export function lessonsOf(product: Product, design: PhoneDesign): Lesson[] {
  const found = [
    stockLesson(product),
    fitLesson(product, design),
    priceLesson(product),
    bugLesson(product),
    faultLesson(product),
    boxLesson(product, design),
    claimLesson(product, design),
    campaignLesson(product),
  ].filter((l) => l !== null);
  if (found.length) return found.sort((a, b) => b.worth - a.worth).slice(0, MOST);
  const profit = totalOf(product.sums);
  return [
    {
      id: 'good',
      text: `Sold ${count(soldBy(product.tally))} of ${count(product.made)}, ${profit < 0 ? 'at a loss of' : 'for a profit of'} ${dollars(profit)}.`,
      cure: 'Nothing here needs a cure. The next one only has to be as good, a year later.',
      place: { at: 'lab', bench: 'drawing' },
      worth: 0,
    },
  ];
}
