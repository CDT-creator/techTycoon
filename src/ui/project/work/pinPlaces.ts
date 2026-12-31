/** Where labels go beside a product, so that none lies on another and every line reaches its part. */
export interface Anchor {
  id: string;
  /** Where its part lies, in pixels. */
  x: number;
  y: number;
  /** The side its label stands on, whatever is nearer. */
  side?: Side;
  /** How tall the label is. */
  height: number;
}
type Side = 'left' | 'right';
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Where the left column begins, as the name of the phone may stand over it. */
  leftTop: number;
}
export interface Place {
  side: Side;
  /** The upper edge of the label. */
  top: number;
}

/** Pixels between two labels under each other. */
const GAP = 5;

/**
 * Labels stand in two columns at the edges of the area, each level with its part as far as there is room. A
 * part goes to the side it is nearer to, unless that column is the fuller one by two.
 */
export function placeLabels(anchors: readonly Anchor[], area: Area): Map<string, Place> {
  const middle = (area.left + area.right) / 2;
  const columns: Record<Side, Anchor[]> = { left: [], right: [] };
  // Those furthest out choose first. What lies in the middle can go either way.
  for (const a of anchors.toSorted((p, q) => Math.abs(q.x - middle) - Math.abs(p.x - middle))) {
    const near = a.side ?? (a.x < middle ? 'left' : 'right');
    const far = near === 'left' ? 'right' : 'left';
    const full = !a.side && columns[near].length > columns[far].length + 1;
    columns[full ? far : near].push(a);
  }
  const places = new Map<string, Place>();
  for (const side of ['left', 'right'] as const) {
    const column = columns[side].toSorted((p, q) => p.y - q.y);
    const top = side === 'left' ? area.leftTop : area.top;
    const tops = stack(column, { ...area, top });
    column.forEach(({ id }, i) => places.set(id, { side, top: tops[i]! }));
  }
  return places;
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

/** Centimetres towards the eye, seen from the middle of the phone, at which a part counts as behind it, and as in front. */
const FAR = -0.2;
const NEAR = -0.02;
/**
 * Whether a part lies on the far side. One on the edge lies there on and off as the phone turns, so it has to come
 * well round before this changes.
 */
export const isBehind = (part: { x: number; z: number }, yaw: number, was: boolean) =>
  part.x * Math.sin(yaw) + part.z * Math.cos(yaw) < (was ? NEAR : FAR);
