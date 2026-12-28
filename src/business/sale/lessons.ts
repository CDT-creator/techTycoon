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
import { aheadOf } from './ahead';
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

function stockLesson(product: Product): Lesson | null {
  const { made, cleared, tally, order } = product;
  const each = eachOf(product);
  const place: Place = { at: 'order' };
  if (cleared > made * NEAR) {
    const cost = cleared * (product.unitCost - each.cleared);
    return {
      id: 'stock',
      text: `Ordered ${count(made)}, sold ${count(soldBy(tally))}. The ${count(cleared)} left over cost ${dollars(cost)} after they were sold off.`,
      cure:
        order.units > order.phones.middle * 1.05
          ? `The middle of the forecast was ${count(order.phones.middle)}. A smaller order and a second one later would have cost less.`
          : 'It was a fair bet that went the wrong way. Asking buyers first makes the forecast narrower.',
      place,
      worth: cost,
    };
  }
  if (tally.missed > made * NEAR)
    return {
      id: 'stock',
      text: `It sold out in week ${product.tally.weeks.findIndex((_, i, w) => soldBy({ ...tally, weeks: w.slice(0, i + 1) }) >= made) + 1}. ${count(tally.missed)} buyers found an empty shelf, worth ${dollars(tally.missed * each.margin)}.`,
      cure: 'When the first week runs ahead of the forecast, a second order takes 20 days.',
      place,
      worth: tally.missed * each.margin,
    };
  return null;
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
      ? `${cure.what} would have given back ${cure.gain.toFixed(2)}, for ${cure.cost > 0 ? `${dollars(cure.cost)} a phone` : 'no more money'}.`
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
    cure: `A low price finds more buyers, each for less. Here it gave away up to ${dollars(given)}.`,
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
        : 'One prototype on the rig costs less than one line that does not hold.',
    place: { at: 'box' },
    worth: cost,
  };
}

function campaignLesson(product: Product): Lesson | null {
  const result = campaignResult(product);
  if (!result || result.margin >= result.cost) return null;
  const { cost, adds, margin } = result;
  return {
    id: 'campaign',
    text: `The campaign cost ${dollars(cost)} and sold ${count(adds)} more phones, worth ${dollars(margin)}.`,
    cure: 'A campaign multiplies what is there. A smaller one would have done.',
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
  return [
    {
      id: 'good',
      text: `Sold ${count(soldBy(product.tally))} of ${count(product.made)}, for ${dollars(totalOf(product.sums))} of profit.`,
      cure: 'Nothing here needs a cure. The next one only has to be as good, a year later.',
      place: { at: 'lab', bench: 'drawing' },
      worth: 0,
    },
  ];
}
