import { create } from 'zustand';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { freeName } from '../../state/naming';

/** Where the player is at home. Kept while the game is open, so coming back finds it unchanged. */
interface HomeState {
  /** Choosing how a new phone starts, instead of standing in the garage. */
  choosing: boolean;
  /** The phone that was put on the bench. Without one it is the last that was worked on. */
  bench: string | null;
}
export const useHome = create<HomeState>()(() => ({ choosing: false, bench: null }));

/** Goes home and offers the ways to start a new phone. Works from any screen. */
export function offerNewPhone() {
  // The clock stands still while a phone is chosen, also when the player comes back.
  useGame.getState().setRunning(false);
  useHome.setState({ choosing: true });
  if (useGame.getState().stack.at(-1)?.name !== 'home')
    useGame.setState({ stack: [{ name: 'home' }] });
}
export const closeNewPhone = () => useHome.setState({ choosing: false });
export const putOnBench = (id: string | null) => useHome.setState({ bench: id });
/** To the garage, with this phone under the lamp. */
export function takeHome(id: string) {
  useHome.setState({ choosing: false, bench: id });
  useGame.setState({ stack: [{ name: 'home' }] });
}

/** Starts from a copy of a design, as a phone of its own, and opens it in the lab. A concept has its whole year. */
export function startFrom(design: PhoneDesign, name = design.name, concept = false): string {
  const { id: _id, createdAt: _made, updatedAt: _changed, ...copy } = structuredClone(design);
  closeNewPhone();
  const id = useGame
    .getState()
    .start({ ...copy, name: freeName(name, useGame.getState().designs) }, concept);
  putOnBench(id);
  return id;
}
