/** How cartons are stacked, as plain sums, so that it can be tested without a picture. */

/** Three across and two deep, one layer on the next. */
const ACROSS = 3;
const DEEP = 2;
const LAYER = ACROSS * DEEP;
/** Centimetres: along, up and back. They are models of cartons, not their true size beside the box. */
export const CARTON = { x: 7, y: 4.8, z: 5.6 };
/** No pile gets higher than this many layers. Then a carton stands for more phones. */
const LAYERS = 6;
const LOTS = [1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000];

/** Phones in one carton, so that the largest order on the dial still makes a pile of a good size. */
export const lotFor = (most: number) =>
  LOTS.find((lot) => most / lot <= LAYER * LAYERS) ?? LOTS.at(-1)!;
export const cartonsFor = (units: number, lot: number) => Math.max(1, Math.round(units / lot));
export const heightOf = (cartons: number) => Math.ceil(cartons / LAYER) * CARTON.y;
export const FOOTPRINT = { x: ACROSS * CARTON.x, z: DEEP * CARTON.z };

/** Where a carton lies in the pile: the back row first, so that every new one is seen to arrive. */
export function placeOf(i: number) {
  const layer = Math.floor(i / LAYER);
  const left = i % LAYER;
  const [row, column] = [Math.floor(left / ACROSS), left % ACROSS];
  // Nobody stacks to the millimetre. The same carton always lies the same way.
  const askew = ((i * 7919) % 13) / 13 - 0.5;
  return {
    x: (column - (ACROSS - 1) / 2) * CARTON.x + askew * 0.35,
    y: (layer + 0.5) * CARTON.y,
    z: (row - (DEEP - 1) / 2) * CARTON.z - askew * 0.3,
    turn: askew * 0.07,
  };
}
