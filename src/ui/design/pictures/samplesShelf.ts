import type { Part } from '../paint';

/** Taken beforehand by samples/bake.mjs, so that opening the cupboard never waits for a camera. */
const shelf = import.meta.glob<string>('./samples/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});
/** A material in grey, with the finish it is best known for. Nothing for one that was added since. */
export const shelfPhoto = (part: Part, id: string): string | undefined =>
  shelf[`./samples/${part}-${id}.webp`];
