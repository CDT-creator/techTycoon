/** How an order is stacked by the door. */
export interface Pile {
  /** Phones that one carton stands for. A thousand, unless there would be more than the trolley can take. */
  each: number;
  /** Cartons in each row, from the bottom up. */
  rows: number[];
  /** Cartons in the lowest row. */
  wide: number;
}

const WIDE = 4;
const HIGH = 4;
const EACH = [1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000];

export function pileOf(units: number): Pile {
  const each = EACH.find((n) => Math.ceil(units / n) <= WIDE * HIGH) ?? EACH.at(-1)!;
  let left = Math.min(WIDE * HIGH, Math.ceil(units / each));
  const wide = Math.min(WIDE, left);
  const rows: number[] = [];
  while (left > 0) {
    const row = Math.min(wide, left);
    rows.push(row);
    left -= row;
  }
  return { each, rows, wide };
}
