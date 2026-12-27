import type { StationId } from '../../../design/stations';
import type { Focus } from '../../../three/phone/model';
import { useLeft } from '../depths';
import type { Station, StationPage } from '../station';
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

/** The page a bench was left at, or its first one. */
export function pageOf(id: StationId, left = useLeft.getState()): StationPage {
  const { pages } = stationViews[id];
  return pages.find((p) => p.id === left.page[id]) ?? pages[0]!;
}

/** What the camera turns to on a bench: the one view of the simple depth, or that of its page. */
export const focusOf = (id: StationId): Focus =>
  useLeft.getState().depth[id] === 'simple' ? stationViews[id].simple : pageOf(id).focus;
