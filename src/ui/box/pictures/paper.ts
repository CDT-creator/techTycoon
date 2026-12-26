import type { Hex } from '../../../design/types';
import { mix, multiply } from '../../../three/box/colour';
import { paperLook } from '../../../three/box/stock';

/** How a colour comes out on a paper. The same sums as the ink on the 3D box. */
export function printedOn(colour: Hex, stock: string): Hex {
  const { tint, opaque } = paperLook(stock);
  if (!tint) return colour;
  return opaque ? mix(colour, tint, 0.12) : multiply(colour, tint);
}
