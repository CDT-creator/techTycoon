import type { StationId } from '../../../design/stations';
import type { PhoneDesign } from '../../../design/types';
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

/** What each bench holds, whatever the year. */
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

/** The pages of a bench that have something to choose for this phone. */
export const pagesOf = (id: StationId, design: PhoneDesign): StationPage[] =>
  stationViews[id].pages.filter((p) => p.open?.if(design) ?? true);

/** The page a bench was left at, or the one that stands in for it on this phone. */
export function pageOf(id: StationId, design: PhoneDesign, left = useLeft.getState()): StationPage {
  const pages = pagesOf(id, design);
  const find = (page?: string) => pages.find((p) => p.id === page);
  const wanted = stationViews[id].pages.find((p) => p.id === left.page[id]);
  return find(wanted?.id) ?? find(wanted?.open?.else) ?? pages[0]!;
}

/** What the camera turns to on a bench: the one view of the simple depth, or that of its page. */
export const focusOf = (id: StationId, design: PhoneDesign): Focus =>
  useLeft.getState().depth[id] === 'simple' ? stationViews[id].simple : pageOf(id, design).focus;
