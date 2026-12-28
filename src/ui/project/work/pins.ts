/** Where labels go beside a product, so that none lies on another and every line reaches its part. */
export interface Anchor {
  id: string;
  /** Where its part lies, in pixels. */
  x: number;
  y: number;
  /** The side its label stands on, whatever is nearer. */
  side?: Side;
  /** How large the label is. */
  width: number;
  height: number;
}
type Side = 'left' | 'right';
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Where the left column begins, when something stands over it. */
  leftTop?: number;
}
export interface Placed {
  id: string;
  side: Side;
  /** The top left corner of the label. */
  left: number;
  top: number;
}

/** Pixels between two labels under each other. */
const GAP = 5;

/**
 * Labels stand in two columns at the edges of the area, each level with its part as far as there is room. A
 * part goes to the side it is nearer to, unless that column is the fuller one by two.
 */
export function placeLabels(anchors: readonly Anchor[], area: Area): Placed[] {
  const middle = (area.left + area.right) / 2;
  const columns: Record<Side, Anchor[]> = { left: [], right: [] };
  // Those furthest out choose first. What lies in the middle can go either way.
  for (const a of anchors.toSorted((p, q) => Math.abs(q.x - middle) - Math.abs(p.x - middle))) {
    const near = a.side ?? (a.x < middle ? 'left' : 'right');
    const far = near === 'left' ? 'right' : 'left';
    const full = !a.side && columns[near].length > columns[far].length + 1;
    columns[full ? far : near].push(a);
  }
  return (['left', 'right'] as const).flatMap((side) => {
    const column = columns[side].toSorted((p, q) => p.y - q.y);
    const top = side === 'left' ? (area.leftTop ?? area.top) : area.top;
    const tops = stack(column, { ...area, top });
    return column.map(({ id, width }, i) => ({
      id,
      side,
      left: side === 'left' ? area.left : area.right - width,
      top: tops[i]!,
    }));
  });
}

/** Puts them level with their parts, then pushes those that overlap down, and then the lot up again. */
function stack(column: readonly Anchor[], { top, bottom }: Area): number[] {
  const tops: number[] = [];
  let free = top;
  for (const { y, height } of column) {
    const at = Math.max(free, y - height / 2);
    tops.push(at);
    free = at + height + GAP;
  }
  let floor = bottom;
  for (let i = column.length - 1; i >= 0; i--) {
    tops[i] = Math.min(tops[i]!, floor - column[i]!.height);
    floor = tops[i]! - GAP;
  }
  return tops;
}
