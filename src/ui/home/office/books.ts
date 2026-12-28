import {
  type Cents,
  monthName,
  type PaymentKind,
  paymentName,
  type Period,
  totalOf,
} from '../../../business';

/** One line of a month: what money was for. */
export interface BookLine {
  kind: PaymentKind;
  name: string;
  amount: Cents;
}

/** A month, or a whole year of long ago, as the money page shows it. */
export interface BookPage {
  key: string;
  /** "January 2008", "All of 2007". */
  title: string;
  income: Cents;
  costs: Cents;
  change: Cents;
  /** What came in and then what went out, the largest first. They add up to `change`. */
  lines: BookLine[];
}

export const keyOf = ({ year, month }: Pick<Period, 'year' | 'month'>) =>
  month ? `${year}-${month}` : `${year}`;

/** The books of the company, the newest page first. */
export function booksOf(periods: readonly Period[]): BookPage[] {
  return periods.toReversed().map((period) => {
    const lines = (Object.entries(period.sums) as [PaymentKind, Cents][])
      .map(([kind, amount]) => ({ kind, name: paymentName(kind), amount }))
      .toSorted(
        (a, b) =>
          Number(b.amount > 0) - Number(a.amount > 0) || Math.abs(b.amount) - Math.abs(a.amount),
      );
    const sum = (list: BookLine[]) => list.reduce((total, l) => total + l.amount, 0);
    return {
      key: keyOf(period),
      title: period.month ? `${monthName(period.month)} ${period.year}` : `All of ${period.year}`,
      income: sum(lines.filter((l) => l.amount > 0)),
      costs: sum(lines.filter((l) => l.amount < 0)),
      change: totalOf(period.sums),
      lines,
    };
  });
}
