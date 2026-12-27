import type { StationId } from '../../stations';
import type { PhoneDesign } from '../../types';
import { settle, sideEffects } from '../settle';
import { brand, drawing, materials } from './body';
import { features, software } from './extras';
import type { Idea, Preset } from './ideas';
import { core, power } from './inside';
import { display, optics } from './sight';

export type { Preset } from './ideas';

const stations: Record<StationId, (d: PhoneDesign) => Idea[]> = {
  drawing,
  materials,
  display,
  optics,
  core,
  power,
  features,
  software,
  brand,
};

/** Three to five for each station, all of them possible to build on this phone in this year. */
export function presetsFor(station: StationId, design: PhoneDesign): Preset[] {
  const seen = new Set<string>();
  return stations[station](design).flatMap(({ id, name, blurb, change }) => {
    const apply = (d: PhoneDesign) => settle(d, change(d));
    const result = apply(design);
    const looks = JSON.stringify(result);
    // In early years two answers can come to the same thing. One card is enough then.
    if (seen.has(looks)) return [];
    seen.add(looks);
    return { id, name, blurb: [blurb, ...sideEffects(station, design, result)].join(' '), apply };
  });
}
