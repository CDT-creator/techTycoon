import type { BoxStyle, PhoneDesign } from '../../design/types';
import { itemSize } from './layout';

/** Every length the box is built from, in centimetres. Box space: lid faces +Z, top is +Y. */
export interface BoxSize {
  style: BoxStyle;
  phone: { w: number; h: number; t: number; r: number; bump: number };
  /** Outside. For the tube, `w` and `d` are both the diameter. */
  w: number;
  h: number;
  d: number;
  /** Thickness of the board. */
  board: number;
  /** Clear space inside the walls. */
  inner: { w: number; h: number };
  /** Depth of the layer the phone lies in, and of the layer under it. */
  deck: number;
  den: number;
}

const BOARD: Record<BoxStyle, number> = {
  lid: 0.18,
  magnetic: 0.24,
  sleeve: 0.14,
  drawer: 0.2,
  slim: 0.07,
  tube: 0.2,
};

export function boxSize(d: PhoneDesign): BoxSize {
  const { style } = d.box;
  const board = BOARD[style];
  const room = Math.min(1, Math.max(0, d.box.room));
  const phone = {
    w: d.body.width / 10,
    h: d.body.height / 10,
    t: d.body.thickness / 10,
    r: d.body.radius / 10,
    bump: d.camera.lenses.length ? d.camera.bump / 10 : 0,
  };
  const margin = style === 'slim' ? 0.45 + room * 0.9 : 0.55 + room * 1.5;
  const inner = { w: phone.w + margin * 2, h: phone.h + margin * 2 };
  const deck = phone.t + phone.bump + 0.25;
  const den = denDepth(d);
  const base = { style, phone, board, inner, deck, den };

  if (style === 'tube') {
    const behind = Math.max(den, 1.2);
    const radius = Math.max(
      Math.hypot(phone.w / 2 + 0.3, phone.t + 0.3),
      Math.hypot(phone.w / 2 - 0.8, behind),
    );
    const across = 2 * (radius + room * 0.9 + board);
    return { ...base, w: across, d: across, h: phone.h + 3.5 + room * 1.4 };
  }
  const head = 0.12 + (style === 'slim' ? 0 : room * 0.35);
  return {
    ...base,
    w: inner.w + board * 2,
    h: inner.h + board * 2,
    d: board * 2 + deck + den + head,
  };
}

/** Flat things are stacked; the tallest solid thing sets the rest. */
function denDepth(d: PhoneDesign): number {
  let flats = 0;
  let tallest = 0;
  for (const id of d.box.contents) {
    const { t, flat } = itemSize(id, d);
    if (flat) flats += t;
    else tallest = Math.max(tallest, t);
  }
  return Math.max(d.box.style === 'slim' ? 0.2 : 0.7, flats + tallest + 0.15);
}
