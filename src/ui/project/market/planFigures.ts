import {
  eachOf,
  type Job,
  LEAST_REORDER,
  type OrderAnswer,
  type Plan,
  type Range,
  REORDER_DAYS,
  STORAGE,
} from '../../../business';
import { measure } from '../../kit';
import { dollars } from '../costs';
import { rivalLine, seenLine } from './worldWords';
import type { Figure } from '../figures';
import { about, changed, crowd, each } from './say';

interface Tried {
  job: Job;
  plan: Plan;
  order: OrderAnswer;
  /** What the campaign costs, and the phones that are wanted with it. */
  loud: number;
  phones: Range;
  /** The same before the campaign that is being tried. */
  was: { left: number; phones: number } | undefined;
}

/** What the order comes to, beside the pile. */
export function planFigures({ job, plan, order, loud, phones, was }: Tried): Figure[] {
  const { cashAfter, cost, payback, evenAt, units } = order;
  const { cash, unitCost, tooMany, tooFew, spent, price } = plan;
  const { received, reordered } = eachOf(plan);
  const borrowed = cashAfter < 0;
  return [
    {
      id: 'left',
      picture: 'cash',
      text: dollars(cashAfter),
      label: borrowed ? 'the bank lends it' : 'left in the bank',
      over: borrowed,
      ...changed(cashAfter, was?.left, about, 50_000),
      story: () => ({
        picture: 'cash',
        figure: dollars(cashAfter),
        about: 'once it is all paid for',
        says: borrowed
          ? 'The bank steps in by itself, for 1% a month. It asks for no reason and forgets nothing.'
          : 'Pay and rent still go out of it at the end of every month until the first phones are sold.',
        heading: 'From the bank',
        lines: [
          { label: 'There now', amount: cash, text: dollars(cash), kind: 'limit' },
          { label: `${measure(units)} phones`, amount: cost, text: dollars(cost) },
          { label: 'The campaign', amount: loud, text: dollars(loud) },
        ],
      }),
    },
    {
      id: 'cost',
      picture: 'carton',
      text: dollars(cost),
      label: 'for the phones',
      story: () => ({
        picture: 'carton',
        figure: dollars(cost),
        about: 'for the phones',
        says: `${measure(units)} phones at ${each(unitCost)}. They are paid for on the day you sign, whoever buys them later.`,
      }),
    },
    {
      id: 'wanted',
      picture: 'forecast',
      text: crowd(phones.middle),
      label: `${crowd(phones.low)} to ${crowd(phones.high)}`,
      ...changed(phones.middle, was?.phones, crowd, 50),
      story: () => ({
        picture: 'forecast',
        figure: `${crowd(phones.low)} to ${crowd(phones.high)}`,
        about: 'would buy one',
        says:
          'What really happens will lie in there. It is a guess because some bugs are still hiding and nobody knows yet how its buyers will talk. Asking them, on the price screen, makes it narrower. ' +
          [seenLine(plan.outlook, job), rivalLine(plan.outlook, job)].filter(Boolean).join(' '),
      }),
    },
    {
      id: 'back',
      picture: 'tick',
      text: payback === null || payback > units ? 'Never' : measure(payback),
      label: 'to cover the bills',
      over: payback === null || evenAt === null || evenAt > phones.low,
      story: () => ({
        picture: 'tick',
        figure: payback === null || payback > units ? 'Never' : measure(payback),
        about: 'phones to cover the bills',
        says: `Each phone that is sold for $${measure(price)} brings in ${each(received)}. So many of them pay for all that is due by launch day. Storage and repairs come on top: ${evenAt === null ? 'this order is not likely to earn those as well' : `with them it takes ${measure(evenAt)}`}.`,
        heading: 'Paid by then',
        lines: [
          { label: 'The phones', amount: cost, text: dollars(cost) },
          { label: 'The campaign', amount: loud, text: dollars(loud) },
          { label: 'Tools, tests and papers', amount: spent, text: dollars(spent) },
        ],
      }),
    },
    {
      id: 'many',
      picture: 'stock',
      text: each(tooMany),
      label: 'lost on a leftover',
      story: () => ({
        picture: 'stock',
        figure: each(tooMany),
        about: 'lost on every phone too many',
        says: `It cost ${each(unitCost)}, waits in the warehouse for ${each(STORAGE)} a week, and goes for ${each(unitCost - tooMany)} when the sale is over. One too few loses ${each(tooFew)}, so neither side is the safe one.`,
        heading: 'One phone',
        lines: sides(tooMany, tooFew),
      }),
    },
    {
      id: 'few',
      picture: 'fans',
      text: each(tooFew),
      label: 'missed if too few',
      story: () => ({
        picture: 'fans',
        figure: each(tooFew),
        about: 'lost on every phone too few',
        says: tooFew
          ? `Somebody stood in the shop with the money and went home without. One too many loses ${each(tooMany)}, so neither side is the safe one.`
          : 'At this price a phone brings in no more than it costs, so nothing is lost with one that is missing.',
        heading: 'One phone',
        lines: sides(tooMany, tooFew),
      }),
    },
    {
      id: 'again',
      picture: 'truck',
      text: `${REORDER_DAYS} days`,
      label: 'for a re-order',
      story: () => ({
        picture: 'truck',
        figure: `${REORDER_DAYS} days`,
        about: 'for a second order',
        says: `If they sell faster than you hoped you can order again: at least ${measure(LEAST_REORDER)} phones, at ${each(reordered)} each, one order at a time. Until they come the shelf is empty.`,
      }),
    },
  ];
}

const sides = (many: number, few: number) => [
  { label: 'Too many', amount: many, text: each(many) },
  { label: 'Too few', amount: few, text: each(few) },
];
