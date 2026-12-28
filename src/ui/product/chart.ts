import type { SaleWeek } from '../../business';

/** Round numbers for a line across a chart. */
const ROUND = [1, 2, 2.5, 5, 10];

/** The largest round number that is well inside a height, for the one line across the chart. */
export function roundLine(top: number): number {
  const wanted = top * 0.72;
  const size = 10 ** Math.floor(Math.log10(Math.max(1, wanted)));
  return (ROUND.findLast((r) => r * size <= wanted) ?? 1) * size;
}

/** How high the chart of the weeks has to reach, and the chart of the stock under it. */
export function heights(weeks: readonly SaleWeek[]) {
  const most = (of: (w: SaleWeek) => number) => Math.max(1, ...weeks.map(of));
  return {
    sales: most((w) => Math.max(w.forecast.high, w.wanted)) * 1.06,
    stock: most((w) => w.stock),
  };
}

/** The forecast as a ribbon through the middle of every column, in a box one wide for each week and 100 high. */
export function ribbon(weeks: readonly SaleWeek[], top: number): string {
  const y = (n: number) => (100 * (1 - n / top)).toFixed(2);
  const last = weeks.length - 1;
  // It runs on to both edges, so that the first and the last column stand on it as well.
  const x = (i: number) => (i === 0 ? 0 : i === last ? weeks.length : i + 0.5);
  const along = (end: 'low' | 'high') => weeks.map((w, i) => `${x(i)} ${y(w.forecast[end])}`);
  return `M${along('high').join('L')}L${along('low').reverse().join('L')}Z`;
}
