import type { PhoneDesign } from '../design/types';
import type { DiaryEntry } from './types';

/** What a change did to the diary: the lines it wrote, and the ones that had to go for them. */
export interface Ink {
  wrote: DiaryEntry[];
  erased: DiaryEntry[];
}
/** A design as it was before a change, with what the change did to the diary. */
export interface Step extends Ink {
  design: PhoneDesign;
}

export const inkBetween = (before: DiaryEntry[], after: DiaryEntry[]): Ink => ({
  wrote: after.filter((line) => !before.includes(line)),
  erased: before.filter((line) => !after.includes(line)),
});

/** Two changes seen as one, for a slider that is still moving. */
export const joinInk = (first: Ink, then: Ink): Ink => ({
  wrote: [...then.wrote, ...first.wrote.filter((line) => !then.erased.includes(line))],
  erased: [...first.erased, ...then.erased.filter((line) => !first.wrote.includes(line))],
});

/** The diary without that change. Lines written about other things since then stay. */
export const withoutInk = (diary: DiaryEntry[], { wrote, erased }: Ink): DiaryEntry[] =>
  [...erased, ...diary.filter((line) => !wrote.includes(line))].sort((a, b) => b.at - a.at);

/** A design that nobody has signed, or not any more. */
export function asDraft({
  signedAt: _when,
  signature: _line,
  ...design
}: PhoneDesign): PhoneDesign {
  return { ...design, stage: 'draft' };
}

/** The box, the buyers and the wall behind the phone are settled long after it is signed. */
const OPEN = ['box', 'aim', 'backdrop', 'updatedAt'] as const;
/** Whether a change touches something that was signed for. */
export const breaksSeal = (signed: PhoneDesign, changed: PhoneDesign) =>
  (Object.keys(signed) as (keyof PhoneDesign)[]).some(
    (key) => !(OPEN as readonly string[]).includes(key) && changed[key] !== signed[key],
  );
