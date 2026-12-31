import {
  campaignResult,
  type Cents,
  dateText,
  dateOn,
  eachOf,
  type PageLine,
  pageOf,
  type Product,
} from '../../business';
import { exact } from '../kit';
import { count, printedScore } from './figures';

/** A line of the honest page, with the stretch it moves the sum along. */
export interface LedgerLine extends PageLine {
  /** Where the sum stood before this line and after it, as shares of the width there is. */
  from: number;
  to: number;
}
export interface Ledger {
  lines: LedgerLine[];
  /** Where nothing is, as a share of the width. */
  zero: number;
  total: Cents;
}

/** Every line of the page as a step from the one before it, so that they add up in sight. */
export function ledgerOf(product: Product): Ledger {
  const { lines, profit } = pageOf(product);
  let sum = 0;
  const steps = lines.map((line) => ({ line, before: sum, after: (sum += line.amount) }));
  const ends = [0, ...steps.map((s) => s.after)];
  const [low, high] = [Math.min(...ends), Math.max(...ends)];
  const at = (amount: Cents) => (amount - low) / (high - low || 1);
  return {
    lines: steps.map(({ line, before, after }) => ({ ...line, from: at(before), to: at(after) })),
    zero: at(0),
    total: profit,
  };
}

/** What stands behind a line, in a sentence or two. */
export function lineStory(line: PageLine, product: Product, opened: number): string {
  const { price, order, tally, reliability } = product;
  const each = eachOf(product);
  const signed = dateText(dateOn(opened, order.day));
  switch (line.kind) {
    case 'sales':
      return `The shops keep a fifth of the $${count(price)} on the tag, so ${exact(each.received)} of every phone reaches the company.`;
    case 'clearance':
      return `What was left went to a clearance house for two fifths of what it had cost.`;
    case 'production':
      return `Signed on ${signed} and paid at once, before a single phone was sold.`;
    case 'reorder':
      return `Starting the line again costs 5% more a phone than the first order did.`;
    case 'tooling':
      return `Moulds, machines and the stamps of the offices that allow a phone to be sold. One bill, however many are made.`;
    case 'test':
      return `Every round finds about half of the bugs that are left.`;
    case 'market':
      return `It made the forecast narrower. It did not make the phone any better.`;
    case 'rig':
      return `Prototypes that were dropped, drowned and bent, so that buyers would not be the first to try.`;
    case 'campaign': {
      const { adds = 0, margin = 0 } = campaignResult(product) ?? {};
      if (!adds) return 'It sells no phone that silence would not have sold.';
      return `It sells ${count(adds)} phones more than silence would have, worth ${exact(margin)} after what they cost to make.`;
    }
    case 'sorry':
      return `A sticker on every box, and a letter to everybody who had believed the old line.`;
    case 'cure':
      return `The prototype was too tight somewhere, and money kept the drawing as it was.`;
    case 'fix':
      return `The first phones off the line had a fault, and the line was set up again.`;
    case 'storage':
      return `30 cents for each phone and each week it waited. The count is phones times weeks.`;
    case 'returns':
      return `Buyers of a phone with a score below 6 bring some of them back. This one got ${printedScore(product)}. Each costs the money returned, less what it still fetches.`;
    case 'repairs':
      return `Under warranty the company pays. ${count(tally.repaired)} came in so far, for a reliability of ${reliability.toFixed(1)} of 2.`;
    default:
      return '';
  }
}
