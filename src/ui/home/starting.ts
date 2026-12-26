import { create } from 'zustand';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';

/** Whether the hub is showing the choice of how to start a new phone. */
export const useNewPhone = create<{ open: boolean }>()(() => ({ open: false }));

/** Goes to the hub and offers the ways to start a new phone. Works from any screen. */
export function offerNewPhone() {
  useNewPhone.setState({ open: true });
  if (useGame.getState().stack.at(-1)?.name !== 'home')
    useGame.setState({ stack: [{ name: 'home' }] });
}
export const closeNewPhone = () => useNewPhone.setState({ open: false });

/** Starts from a copy of a design, as a phone of its own, and opens the designer. */
export function startFrom(design: PhoneDesign, name = design.name): string {
  const { id: _id, createdAt: _made, updatedAt: _changed, ...copy } = structuredClone(design);
  closeNewPhone();
  return useGame.getState().start({ ...copy, name: freeName(name) });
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
