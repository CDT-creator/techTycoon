import type { Facts } from '../../design/engineering';
import { dropsOf } from '../../design/engineering/scores/hand';
import type { PhoneDesign } from '../../design/types';
import { luck } from '../luck';

/** What the lab measures one after another, beside the same figure of the drawing board. */
export type MeasuredId = 'hours' | 'warm' | 'held' | 'weight' | 'drop';

/** Lab and drawing board never agree to the last digit. Nobody could feel a difference this small. */
const OFF = 0.02;
/** How far the lab is from the drawing board with one figure of a phone: 1.01 is a hundredth more. */
export const offBy = (seed: number, { id }: Pick<PhoneDesign, 'id'>, figure: MeasuredId) =>
  1 + (luck(seed, id, 'measured', figure) * 2 - 1) * OFF;

/** From what height a phone falls on stone and still works, in metres. */
export const dropOf = (f: Facts) => 0.3 + Math.max(0, dropsOf(f).level) * 1.9;
