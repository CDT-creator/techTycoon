import {
  eachOf,
  MOST_POINTS,
  pageOf,
  printed,
  printedParts,
  type Product,
  prospectOf,
  type ScoreParts,
  soldBy,
  tiedIn,
  weeksFor,
} from '../../business';
import { exact, measure, signed } from '../kit';
import type { ObjectId } from '../lab/objects';
import { dollars } from '../project';
import type { Story } from '../project/Story';

export type FigureId = 'score' | 'price' | 'sold' | 'stock' | 'money' | 'fans';

/** One line of the column beside the phone. */
export interface Figure {
  id: FigureId;
  picture: ObjectId;
  text: string;
  /** Said after the number, smaller. */
  unit?: string;
  label: string;
  /** Not as it should be. */
  over?: boolean;
  /** Told by a tap on it. */
  story(): Story;
}

export const count = (n: number) => measure(Math.round(n));
/** As the papers print it, so that it is the same figure wherever it stands. */
export const printedScore = ({ score }: Pick<Product, 'score'>) => printed(score).toFixed(1);

const PARTS: Record<keyof ScoreParts, string> = {
  fit: 'Fit: does it suit them?',
  value: 'Value: is it worth it?',
  reliability: 'Reliability: does it work?',
  design: 'Design: do they want it?',
};
const partIds = Object.keys(PARTS) as (keyof ScoreParts)[];

function scoreFigure(product: Product): Figure {
  const { word } = product;
  const parts = printedParts(product.parts);
  const text = printedScore(product);
  const apart = Math.abs(word).toFixed(1);
  const buyers =
    apart === '0.0'
      ? 'Its buyers say the same.'
      : `Its buyers rate it ${apart} ${word > 0 ? 'higher' : 'lower'}, and they talk.`;
  return {
    id: 'score',
    picture: 'review',
    text,
    unit: 'of 10',
    label: 'from reviewers',
    over: product.score < 5,
    story: () => ({
      picture: 'review',
      figure: text,
      about: 'from the reviewers',
      says: `Four papers wrote about it, one for each part. ${buyers}`,
      heading: 'What each part earned',
      lines: partIds.map((id) => ({
        label: PARTS[id],
        amount: parts[id] / MOST_POINTS[id],
        text: `${parts[id].toFixed(1)} of ${MOST_POINTS[id]}`,
      })),
    }),
  };
}

function priceFigure(product: Product): Figure {
  const { price, fair, unitCost } = product;
  const { received, margin } = eachOf(product);
  const by = Math.round((price / fair - 1) * 100);
  const line = (label: string, amount: number) => ({ label, amount, text: exact(amount) });
  return {
    id: 'price',
    picture: 'cost',
    text: `$${count(price)}`,
    label: 'in the shops',
    story: () => ({
      picture: 'cost',
      figure: `$${count(price)}`,
      about: 'in the shops',
      says: by
        ? `Its buyers found $${count(fair)} fair. This is ${Math.abs(by)}% ${by > 0 ? 'more' : 'less'}.`
        : 'Just what its buyers found fair.',
      heading: 'Where the money of one phone goes',
      lines: [
        line('Kept by the shop', price * 100 - received),
        line('Making the phone', unitCost),
        line(margin < 0 ? 'Lost by the company' : 'Left for the company', Math.abs(margin)),
      ],
    }),
  };
}

function soldFigure(product: Product): Figure {
  const { tally, order, closed } = product;
  const sold = count(soldBy(tally));
  const week = tally.weeks.length;
  const { low, middle, high } = order.phones;
  const lines = [
    { label: 'Sold', amount: soldBy(tally) },
    { label: 'Found an empty shelf', amount: tally.missed },
    { label: 'Forecast, at worst', amount: low, kind: 'limit' as const },
    { label: 'Forecast, the middle', amount: middle, kind: 'limit' as const },
    { label: 'Forecast, at best', amount: high, kind: 'limit' as const },
  ];
  return {
    id: 'sold',
    picture: 'shop',
    text: sold,
    label: week === 0 ? 'sold so far' : week === 1 ? 'sold in a week' : `sold in ${week} weeks`,
    story: () => ({
      picture: 'shop',
      figure: sold,
      about: closed === null ? 'sold so far' : 'sold in all',
      says: `The forecast speaks of all ${weeksFor(product.score)} weeks. Each week sells 85% of the one before it, so the first half brings most of the money.`,
      heading: 'Beside the forecast',
      lines: lines.filter((l) => l.amount > 0).map((l) => ({ ...l, text: count(l.amount) })),
    }),
  };
}

function stockFigure(product: Product): Figure {
  const { tally, coming, closed, cleared, made } = product;
  const tied = tiedIn(product);
  const { received, reordered } = eachOf(product);
  const open = closed === null;
  const left = open ? tally.stock : cleared;
  const line = (label: string, amount: number) => ({ label, amount, text: dollars(amount) });
  const coming_ = coming
    ? ` ${count(coming.units)} more are on their way, at ${exact(reordered)} each.`
    : '';
  const after = left
    ? 'They were sold off for two fifths of what they had cost.'
    : 'Every phone that was made has found an owner.';
  return {
    id: 'stock',
    picture: 'stock',
    text: count(left),
    label: open ? 'in stock' : 'left over',
    over: open && !left,
    story: () => ({
      picture: 'stock',
      figure: count(left),
      about: open ? 'in the warehouse' : 'left over',
      says: open
        ? `${count(made)} were made. Each one waiting costs 30 cents a week.${coming_}`
        : after,
      ...(tied.phones > 0 && {
        heading: `What ${count(tied.phones)} phones stand for`,
        lines: [
          line('Paid to make them', tied.cost),
          line('Sold off today', tied.cleared),
          line('Sold to buyers', tied.phones * received),
        ],
      }),
    }),
  };
}

function moneyFigure(product: Product): Figure {
  const { profit } = pageOf(product);
  const { phones, cost } = tiedIn(product);
  const { end } = prospectOf(product);
  const lost = profit < 0;
  const over = product.closed !== null;
  const line = (label: string, amount: number) => ({
    label,
    amount: Math.max(0, amount),
    text: dollars(amount),
  });
  const waiting = phones
    ? `${count(phones)} phones are paid for and not sold yet, so it is too early to call it a profit or a loss.`
    : 'Everything that was made is sold. Only repairs are still to come.';
  return {
    id: 'money',
    picture: 'cash',
    text: dollars(profit),
    label: over ? (lost ? 'lost on it' : 'of profit') : 'in minus out',
    over: over && lost,
    story: () => ({
      picture: 'cash',
      figure: exact(profit),
      about: over ? (lost ? 'lost on this phone' : 'of profit') : 'in minus out, so far',
      says: over
        ? 'All it brought in, less all it cost. Pay and rent belong to the company and are not in it.'
        : waiting,
      ...(!over && {
        heading: 'What else there is to it',
        lines: [
          line('Tied up in stock', cost),
          // Before the first week nobody knows more than the forecast.
          ...(product.tally.weeks.length ? [line('At the end, by the curve', end.profit)] : []),
        ],
      }),
    }),
  };
}

function fansFigure({ tally, score }: Product): Figure {
  const { fans } = tally;
  const each = (3 * (score - 4)).toFixed(1);
  const label = fans < 0 ? 'fans lost' : 'fans won';
  return {
    id: 'fans',
    picture: 'fans',
    text: signed(fans, count),
    label,
    over: fans < 0,
    story: () => ({
      picture: 'fans',
      figure: signed(fans, count),
      about: label,
      says:
        score >= 4
          ? `Of every hundred buyers ${each} become fans. They look at whatever comes next, without any advertising. A better phone wins more of them.`
          : 'Buyers of a phone below 4.0 stop following the company.',
    }),
  };
}

/** What a phone has done so far. Every figure can say where it comes from. */
export const figuresFor = (product: Product): Figure[] => [
  scoreFigure(product),
  priceFigure(product),
  soldFigure(product),
  stockFigure(product),
  moneyFigure(product),
  fansFigure(product),
];
