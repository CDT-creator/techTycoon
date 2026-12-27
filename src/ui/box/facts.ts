import { catalog, pick } from '../../design/catalog';
import type { Figures } from '../../design/engineering';
import type { BoxDesign, BoxStyle, PhoneDesign } from '../../design/types';
import type { Settings } from '../../state/store';
import { type BoxSize, boxSize } from '../../three/box/size';

type Units = Settings['units'];

/** Grams in a cubic centimetre of box board. */
const BOARD = 0.68;
/** Layers of board across the front and back, layers round the sides, and grams of fittings. */
const LAYERS: Record<BoxStyle, { faces: number; walls: number; fittings: number }> = {
  lid: { faces: 2.6, walls: 1.7, fittings: 0 },
  sleeve: { faces: 3, walls: 1.8, fittings: 0 },
  drawer: { faces: 3, walls: 1.9, fittings: 1 },
  magnetic: { faces: 3, walls: 1.4, fittings: 16 },
  tube: { faces: 2, walls: 1.4, fittings: 0 },
  slim: { faces: 2.2, walls: 1.2, fittings: 2 },
};
/** Grams in a square centimetre of tray. */
const TRAY: Record<BoxDesign['tray'], number> = { pulp: 0.1, card: 0.09, foam: 0.05, velvet: 0.16 };

/** What the empty box weighs, in grams. */
export function boxWeight(d: PhoneDesign, size: BoxSize = boxSize(d)): number {
  const { faces, walls, fittings } = LAYERS[size.style];
  const round = size.style === 'tube';
  const face = round ? Math.PI * (size.w / 2) ** 2 : size.w * size.h;
  const wall = round ? Math.PI * size.w * size.h : 2 * (size.w + size.h) * size.d;
  const board = (face * faces + wall * walls) * size.board * BOARD;
  return Math.round(board + size.inner.w * size.inner.h * TRAY[d.box.tray] + fittings);
}

export interface BoxFacts {
  /** Dollars for the box and what is in it, the phone aside. */
  cost: number;
  /** Grams, with the phone and everything else inside. */
  weight: number;
  /** Centimetres, standing up. */
  size: { w: number; h: number; d: number };
  /** Things in the box besides the phone. */
  count: number;
}

export function boxFacts(d: PhoneDesign, figures: Pick<Figures, 'cost' | 'weight'>): BoxFacts {
  const size = boxSize(d);
  const { contents } = d.box;
  const things = contents.reduce((sum, id) => sum + pick(catalog.boxItems, id).weight, 0);
  return {
    cost: figures.cost.lines.find((l) => l.label === 'Box, charger and manual')?.amount ?? 0,
    weight: figures.weight + things + boxWeight(d, size),
    size: { w: size.w, h: size.h, d: size.d },
    count: contents.length,
  };
}

/** Space round the phone in millimetres, for a setting of the room slider. */
export function gapAt(d: PhoneDesign, room: number): number {
  const { w, board, phone } = boxSize({ ...d, box: { ...d.box, room } });
  return ((w - board * 2 - phone.w) / 2) * 10;
}

const PALLET = { w: 120, d: 80, h: 135 };
/** Boxes on one pallet, stacked the best way round. */
export function perPallet({ w, h, d }: BoxFacts['size']): number {
  const fit = (x: number, y: number, z: number) =>
    Math.floor(PALLET.w / x) * Math.floor(PALLET.d / y) * Math.floor(PALLET.h / z);
  const ways = [
    [w, h, d],
    [h, w, d],
    [w, d, h],
    [d, w, h],
    [h, d, w],
    [d, h, w],
  ] as const;
  return Math.max(...ways.map((way) => fit(...way)));
}

export const showWeight = (grams: number, units: Units) =>
  units === 'imperial' ? `${(grams / 28.35).toFixed(1)} oz` : `${Math.round(grams)} g`;

export const showSize = ({ w, h, d }: BoxFacts['size'], units: Units) => {
  const by = units === 'imperial' ? 2.54 : 1;
  const sides = [h, w, d].map((side) => (side / by).toFixed(1)).join(' × ');
  return `${sides} ${units === 'imperial' ? 'in' : 'cm'}`;
};

/** Room taken up, for saying how much a change adds. `cubed` is in cubic centimetres. */
export const showVolume = (cubed: number, units: Units) =>
  units === 'imperial' ? `${Math.round(cubed / 16.39)} in³` : `${Math.round(cubed)} cm³`;
