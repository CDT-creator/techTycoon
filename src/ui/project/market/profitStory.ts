import { type Cents, eachOf } from '../../../business';
import { measure } from '../../kit';
import type { Story } from '../Story';
import { about } from './say';

interface Sum {
  /** Phones that are made, and those of them that are sold, as expected. */
  made: number;
  sold: number;
  /** Dollars in the shop. */
  price: number;
  unitCost: Cents;
  /** Tools, tests and papers so far. */
  spent: Cents;
  campaign: Cents;
  profit: Cents;
}

/** How a profit that is only expected adds up. */
export function profitStory(sum: Sum): Story {
  const { made, sold, price, unitCost, spent, campaign, profit } = sum;
  const { received, cleared } = eachOf(sum);
  const left = made - sold;
  const [income, soldOff, making] = [sold * received, left * cleared, made * unitCost];
  const line = (label: string, amount: Cents, kind?: 'rest') => ({
    label,
    amount,
    text: about(amount),
    ...(kind && { kind }),
  });
  return {
    picture: 'cash',
    figure: about(profit),
    about: profit < 0 ? 'is what it would lose' : 'would be left',
    says: left
      ? `That is with ${measure(made)} phones at $${measure(price)}, of which ${measure(sold)} are sold.`
      : `That is with ${measure(made)} phones at $${measure(price)}, and all of them sold.`,
    heading: 'What comes in, and where it goes',
    lines: [
      line('Comes in', income),
      ...(left ? [line('Sold off at the end', soldOff)] : []),
      line('Making them', making, 'rest'),
      line('Tools, tests and papers', spent, 'rest'),
      ...(campaign ? [line('The campaign', campaign, 'rest')] : []),
      // What the other lines leave open: phones that were mended, came back or waited in the warehouse.
      line('Repairs and storage', income + soldOff - making - spent - campaign - profit, 'rest'),
    ],
  };
}
