import { useMemo } from 'react';
import { type Settings, useGame } from '../../state/store';
import { measure } from '../kit';

const GRAMS = 28.35;
const MILLIMETRES = 25.4;

/** The last digit is a tenth or a hundredth, and one more where that would read as nothing. */
const fine = (n: number, step: number, unit: string) =>
  measure(n, n !== 0 && Math.abs(n) < step / 2 ? step / 10 : step, unit);

/** Writes lengths and weights the way the player reads them. The design itself stays metric. */
export function unitsFor(units: Settings['units']) {
  if (units === 'imperial') {
    const inches = (mm: number) => fine(mm / MILLIMETRES, 0.01, 'in');
    return {
      weight: (grams: number) => fine(grams / GRAMS, 0.1, 'oz'),
      thick: inches,
      length: inches,
    };
  }
  return {
    weight: (grams: number) => measure(Math.round(grams), 1, 'g'),
    thick: (mm: number) => measure(mm, 0.1, 'mm'),
    /** To the half millimetre, and whole when it is whole. */
    length: (mm: number) => measure(mm, Number.isInteger(mm) ? 1 : 0.1, 'mm'),
  };
}

export function useUnits() {
  const units = useGame((s) => s.settings.units);
  return useMemo(() => unitsFor(units), [units]);
}
