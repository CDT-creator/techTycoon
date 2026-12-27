import { create } from 'zustand';
import type { StationId } from '../../design/stations';
import type { Depth } from './station';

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
