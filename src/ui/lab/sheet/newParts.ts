import { partsOf } from '../../../design/engineering/problems/rules';
import { type StationId, stationOf } from '../../../design/stations';
import type { PhoneDesign } from '../../../design/types';
import { FIRST_YEAR } from '../../../design/years';
import { factsOf } from '../../design/figures';

export interface NewPart {
  name: string;
  station: StationId;
}

/**
 * Parts that arrive in the year of the phone, so nobody has built with them before.
 * What was on sale when the game begins was not new even then. Paint and the box
 * are left out, because they give a factory no trouble.
 */
export function newParts(design: PhoneDesign): NewPart[] {
  if (design.year <= FIRST_YEAR) return [];
  const found = new Map<string, StationId>();
  for (const [group, name, year] of partsOf(factsOf(design))) {
    const station = stationOf(group, name);
    if (year === design.year && station && station !== 'brand') found.set(name, station);
  }
  return [...found].map(([name, station]) => ({ name, station }));
}
