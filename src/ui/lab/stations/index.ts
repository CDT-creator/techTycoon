import type { StationId } from '../../../design/stations';
import type { Station } from '../station';
import { brand } from './brand';
import { core } from './core';
import { drawing } from './drawing';
import { display } from './display';
import { features } from './features';
import { materials } from './materials';
import { optics } from './optics';
import { power } from './power';
import { software } from './software';

/** What each bench holds. */
export const stationViews: Record<StationId, Station> = {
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
