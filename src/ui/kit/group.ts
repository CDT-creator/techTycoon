interface Box {
  left: number;
  top: number;
  width: number;
}

/**
 * Which item an arrow key leads to in a wrapped group of buttons. Left and right
 * follow reading order and wrap round; up and down go to the nearest item in the
 * next row, or act like left and right when there is only one row.
 */
export function nextInGroup(items: Box[], from: number, key: string): number | null {
  const last = items.length - 1;
  if (key === 'Home') return 0;
  if (key === 'End') return last;
  if (key === 'ArrowRight') return from === last ? 0 : from + 1;
  if (key === 'ArrowLeft') return from === 0 ? last : from - 1;
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return null;

  const down = key === 'ArrowDown';
  const here = items[from]!;
  const rows = [...new Set(items.map((i) => i.top))].sort((a, b) => a - b);
  if (rows.length === 1) return nextInGroup(items, from, down ? 'ArrowRight' : 'ArrowLeft');
  const row = rows[rows.indexOf(here.top) + (down ? 1 : -1)];
  if (row === undefined) return null;
  const middle = (b: Box) => b.left + b.width / 2;
  const distance = (i: number) => Math.abs(middle(items[i]!) - middle(here));
  return items
    .map((_, i) => i)
    .filter((i) => items[i]!.top === row)
    .reduce((a, b) => (distance(b) < distance(a) ? b : a));
}
