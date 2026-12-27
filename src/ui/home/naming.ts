import type { PhoneDesign } from '../../design/types';

/** Letters a phone's name may have, wherever it comes from. */
export const NAME_ROOM = 24;

type Named = Pick<PhoneDesign, 'name'>;

/** The front of a name, cut short so that an ending still fits. Never through the middle of an emoji. */
const cut = (name: string, ending = '') =>
  name
    .slice(0, NAME_ROOM - ending.length)
    .replace(/[\uD800-\uDBFF]$/, '')
    .trimEnd() + ending;

/** "Nightjar", then "Nightjar 2", so two phones on the shelf are never confused. */
export function freeName(name: string, designs: Named[]): string {
  const taken = new Set(designs.map((d) => d.name));
  const first = cut(name);
  if (!taken.has(first)) return first;
  for (let n = 2; ; n++) {
    const next = cut(name, ` ${n}`);
    if (!taken.has(next)) return next;
  }
}

// prettier-ignore
const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];

/** "Model One", then the next number that is free. */
export function modelName(designs: Named[]): string {
  const taken = new Set(designs.map((d) => d.name));
  for (let n = 0; ; n++) {
    const name = `Model ${NUMBERS[n] ?? n + 1}`;
    if (!taken.has(name)) return name;
  }
}

/** What a phone made after another is called: "Model Two" after "Model One", "Nightjar 2" after "Nightjar". */
export function sequelName(name: string, designs: Named[]): string {
  if (NUMBERS.some((n) => name === `Model ${n}`)) return modelName(designs);
  return freeName(name.replace(/ \d+$/, ''), designs);
}
