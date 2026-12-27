/** Turns a line drawn by a finger, or by the script, into ink from a broad nib. */
export interface Dot {
  x: number;
  y: number;
}
export type Stroke = Dot[];

/** A smooth curve through every point, cut into short pieces. */
export function smooth(points: Stroke, piece: number): Stroke {
  if (points.length < 3) return points;
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]!;
  const out: Stroke = [at(0)];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = Math.max(1, Math.round(Math.hypot(c.x - b.x, c.y - b.y) / piece));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const along = (p: number, q: number, r: number, u: number) =>
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - u) * t * t +
          (3 * q - p - 3 * r + u) * t ** 3);
      out.push({ x: along(a.x, b.x, c.x, d.x), y: along(a.y, b.y, c.y, d.y) });
    }
  }
  return out;
}

/** The nib is held at this angle: strokes along it are thin, strokes across it are full. */
const NIB = -0.7;
const THIN = 0.32;
/** Round ends hide the joins, so a few widths are enough. */
const WIDTHS = 7;

export interface InkPath {
  d: string;
  width: number;
}

/** The first part of the strokes as ink, one path for each width. `shown` runs from 0 to 1. */
export function inkOf(strokes: Stroke[], nib: number, shown = 1): InkPath[] {
  const all = strokes.reduce((sum, s) => sum + s.length, 0);
  let left = Math.ceil(all * shown);
  const paths = Array.from({ length: WIDTHS }, () => '');
  let was = 0.6;
  for (const stroke of strokes) {
    const count = Math.min(left, stroke.length);
    left -= count;
    if (count === 1) {
      const { x, y } = stroke[0]!;
      paths[WIDTHS - 1] += `M${round(x)} ${round(y)}h0.01`;
    }
    for (let i = 1; i < count; i++) {
      const [a, b] = [stroke[i - 1]!, stroke[i]!];
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const full = THIN + (1 - THIN) * Math.abs(Math.sin(angle - NIB));
      // Ink does not jump from thin to thick.
      was += (full - was) * 0.35;
      const at = Math.min(WIDTHS - 1, Math.max(0, Math.round(was * (WIDTHS - 1))));
      paths[at] += `M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`;
    }
  }
  return paths
    .map((d, i) => ({ d, width: (Math.max(1, i) / (WIDTHS - 1)) * nib }))
    .filter((p) => p.d);
}
const round = (n: number) => Math.round(n * 100) / 100;

/** How far the pen has gone. */
export const lengthOf = (strokes: Stroke[]) =>
  strokes.reduce(
    (sum, s) =>
      sum + s.reduce((n, p, i) => n + (i && Math.hypot(p.x - s[i - 1]!.x, p.y - s[i - 1]!.y)), 0),
    0,
  );
export const widthOf = (strokes: Stroke[]) => (strokes.length ? boundsOf(strokes).width : 0);

export function boundsOf(strokes: Stroke[]) {
  const dots = strokes.flat();
  const [xs, ys] = [dots.map((d) => d.x), dots.map((d) => d.y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}
