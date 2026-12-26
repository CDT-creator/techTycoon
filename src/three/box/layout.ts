import type { PhoneDesign } from '../../design/types';

/** Space one item takes, lying down. Centimetres. */
export interface ItemSize {
  w: number;
  h: number;
  t: number;
  /** Paper, cloth and other sheets, which are stacked and fanned out. */
  flat: boolean;
  /** Loops of cord and clear plastic let light through, so their shadow is faint. */
  open?: boolean;
}
export interface Spot {
  x: number;
  y: number;
  z: number;
  /** Turn on the table, radians. */
  turn: number;
}

const solid = (w: number, h: number, t: number): ItemSize => ({ w, h, t, flat: false });
const loop = (w: number, h: number, t: number): ItemSize => ({ w, h, t, flat: false, open: true });
const sheet = (w: number, h: number, t: number): ItemSize => ({ w, h, t, flat: true });

const SIZES: Record<string, ItemSize> = {
  cable: loop(6.4, 6.4, 0.75),
  cableBraided: loop(6.4, 6.4, 0.75),
  charger: solid(3.6, 4.6, 2.3),
  chargerFast: solid(4.6, 5.6, 2.6),
  chargerDesk: solid(7, 7, 0.9),
  guide: sheet(6, 10.5, 0.14),
  letter: sheet(6.2, 9.4, 0.05),
  simPin: loop(1.4, 2.6, 0.12),
  earphones: loop(6, 6, 0.9),
  earbuds: solid(5.6, 4.6, 2.3),
  adapter: loop(1.4, 6.6, 0.75),
  cloth: sheet(7, 7, 0.12),
  stickers: sheet(6.2, 9.4, 0.04),
  postcards: sheet(7.2, 10, 0.16),
  poster: sheet(6.4, 9, 0.16),
  pin: solid(2.2, 2.2, 0.4),
  strap: loop(3, 7, 0.5),
  stand: solid(5.4, 6.4, 0.9),
  toteBag: sheet(8, 9.6, 0.5),
  memoryCard: solid(2.6, 3.2, 0.25),
};

/** Sizes for things made to fit the phone come from the phone. */
export function itemSize(id: string, d: PhoneDesign): ItemSize {
  const w = d.body.width / 10;
  const h = d.body.height / 10;
  const t = d.body.thickness / 10;
  if (id === 'caseClear') return { ...sheet(w + 0.3, h + 0.3, t * 0.75 + 0.15), open: true };
  if (id === 'caseLeather') return sheet(w + 0.6, h + 0.5, 0.45);
  if (id === 'screenFilm') return { ...sheet(w - 0.3, h - 0.3, 0.05), open: true };
  return SIZES[id] ?? sheet(6, 9, 0.1);
}

/** Puts things in rows no wider than `width`. Returns centres, with y counting down from 0. */
export function rows(sizes: { w: number; h: number }[], width: number, gap: number) {
  const lines: { items: number[]; w: number; h: number }[] = [];
  sizes.forEach((s, i) => {
    let line = lines.find((l) => l.w + gap + s.w <= width && l.h >= s.h * 0.62);
    if (!line) lines.push((line = { items: [], w: -gap, h: 0 }));
    line.items.push(i);
    line.w += gap + s.w;
    line.h = Math.max(line.h, s.h);
  });
  const spots: { x: number; y: number }[] = [];
  let top = 0;
  for (const line of lines) {
    let left = -line.w / 2;
    for (const i of line.items) {
      const { w } = sizes[i]!;
      spots[i] = { x: left + w / 2, y: top - line.h / 2 };
      left += w + gap;
    }
    top -= line.h + gap;
  }
  return { spots, depth: Math.max(0, -top - gap), width: Math.max(0, ...lines.map((l) => l.w)) };
}

/** Where things lie in the layer under the phone: sheets at the bottom, the rest on top. */
export function packed(sizes: ItemSize[], inner: { w: number; h: number }): Spot[] {
  const spots: Spot[] = [];
  let floor = 0;
  sizes.forEach((s, i) => {
    if (!s.flat) return;
    spots[i] = { x: 0, y: 0, z: floor, turn: 0 };
    floor += s.t;
  });
  const solids = sizes.flatMap((s, i) => (s.flat ? [] : [i]));
  const laid = rows(
    solids.map((i) => sizes[i]!),
    inner.w,
    0.2,
  );
  // More than one layer's worth goes on in further layers.
  const shift = Math.min(laid.depth, inner.h) / 2;
  solids.forEach((i, k) => {
    const { x, y } = laid.spots[k]!;
    const level = Math.floor(-y / inner.h);
    spots[i] = { x, y: y + level * inner.h + shift, z: floor + level * 0.4, turn: 0 };
  });
  return spots;
}

const FAN = 4;
/** Paper this thin is fanned out. Cases and bags lie by themselves. */
const THIN = 0.2;

/**
 * Where things lie once unpacked: sheets fanned in piles, the rest beside them.
 * The width grows with the count, to keep the whole scene the shape of a phone screen.
 */
export function laidOut(sizes: ItemSize[], sceneHeight: number) {
  const thin = (s: ItemSize) => s.flat && s.t < THIN;
  const sheets = sizes.flatMap((s, i) => (thin(s) ? [i] : []));
  const solids = sizes.flatMap((s, i) => (thin(s) ? [] : [i]));
  const piles: number[][] = [];
  sheets.forEach((i, k) => {
    if (k % FAN === 0) piles.push([]);
    piles.at(-1)!.push(i);
  });
  const cells = [
    ...piles.map((pile) => ({
      w: Math.max(...pile.map((i) => sizes[i]!.w)) + (pile.length - 1) * 1.7,
      h: Math.max(...pile.map((i) => sizes[i]!.h)) + (pile.length - 1) * 0.5,
      items: pile,
    })),
    ...solids.map((i) => ({ w: sizes[i]!.w, h: sizes[i]!.h, items: [i] })),
  ].sort((a, b) => b.h - a.h);

  let width = 12;
  let plan = rows(cells, width, 0.9);
  while (width < 40 && (plan.depth * 0.75 + sceneHeight) * 0.46 > width) {
    width += 1;
    plan = rows(cells, width, 0.9);
  }
  const spots: Spot[] = [];
  cells.forEach((cell, c) => {
    const { x, y } = plan.spots[c]!;
    let z = 0;
    cell.items.forEach((i, k) => {
      const away = k - (cell.items.length - 1) / 2;
      spots[i] = { x: x + away * 1.7, y: y - away * 0.5, z, turn: away * -0.05 };
      z += sizes[i]!.t + 0.02;
    });
  });
  return { spots, depth: plan.depth, width: plan.width };
}
