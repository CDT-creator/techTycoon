import { type StationId, stationOf } from './stations';
import type { PhoneDesign } from './types';
import { isNew } from './days';
import { partsIn } from './worked';

export interface NewPart {
  name: string;
  station: StationId;
}

/**
 * Parts that have only just arrived, so hardly anybody has built with them. Paint and the box are
 * left out, because they give a factory no trouble.
 */
export function newParts(design: PhoneDesign): NewPart[] {
  const found = new Map<string, StationId>();
  for (const { group, name, part } of partsIn(design)) {
    if (!isNew(part, design)) continue;
    const station = stationOf(group, name);
    if (station && station !== 'brand') found.set(name, station);
  }
  return [...found].map(([name, station]) => ({ name, station }));
}
