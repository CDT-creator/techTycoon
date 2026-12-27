import { create } from 'zustand';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';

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
  useHome.setState({ choosing: true });
  if (useGame.getState().stack.at(-1)?.name !== 'home')
    useGame.setState({ stack: [{ name: 'home' }] });
}
export const closeNewPhone = () => useHome.setState({ choosing: false });
export const putOnBench = (id: string) => useHome.setState({ bench: id });

/** Starts from a copy of a design, as a phone of its own, and opens it in the lab. */
export function startFrom(design: PhoneDesign, name = design.name): string {
  const { id: _id, createdAt: _made, updatedAt: _changed, ...copy } = structuredClone(design);
  closeNewPhone();
  const id = useGame.getState().start({ ...copy, name: freeName(name) });
  putOnBench(id);
  return id;
}

/** "Nightjar", then "Nightjar 2", so two phones on the shelf are never confused. */
export function freeName(name: string, designs = useGame.getState().designs): string {
  const taken = new Set(designs.map((d) => d.name));
  if (!taken.has(name)) return name;
  for (let n = 2; ; n++) if (!taken.has(`${name} ${n}`)) return `${name} ${n}`;
}

// prettier-ignore
const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];

/** "Model One", then the next number that is free. */
export function modelName(designs = useGame.getState().designs): string {
  const taken = new Set(designs.map((d) => d.name));
  for (let n = 0; ; n++) {
    const name = `Model ${NUMBERS[n] ?? n + 1}`;
    if (!taken.has(name)) return name;
  }
}

/** What a phone made after another is called: "Model Two" after "Model One", "Nightjar 2" after "Nightjar". */
export function sequelName(name: string, designs = useGame.getState().designs): string {
  if (NUMBERS.some((n) => name === `Model ${n}`)) return modelName(designs);
  return freeName(name.replace(/ \d+$/, ''), designs);
}
