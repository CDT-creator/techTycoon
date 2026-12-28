import { create } from 'zustand';
import type { StationId } from '../../design/stations';
import type { Depth } from './station';
import type { PlaceId } from './StationRail';

/** How deep each station was left, and which page was open. Kept while the game is open. */
interface Left {
  depth: Partial<Record<StationId, Depth>>;
  page: Partial<Record<StationId, string>>;
}
export const useLeft = create<Left>()(() => ({ depth: {}, page: {} }));

export const setDepth = (id: StationId, depth: Depth) =>
  useLeft.setState((s) => ({ depth: { ...s.depth, [id]: depth } }));
export const setPage = (id: StationId, page: string) =>
  useLeft.setState((s) => ({ page: { ...s.page, [id]: page } }));

/** The place in the lab where each phone was left. Whoever sends the player to a bench sets it first. */
const places = new Map<string, PlaceId>();
export const placeOf = (design: string) => places.get(design);
export const leaveAt = (design: string, place: PlaceId) => void places.set(design, place);
