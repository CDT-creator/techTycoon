import type { Object3D } from 'three';

/**
 * How far a phone in development has come. `frame` is a bare frame, `board` has the board and the battery in it,
 * `screen` has its screen, its cameras and its keys and still no back, and `body` is the whole phone.
 */
export type Built = 'frame' | 'board' | 'screen' | 'body';

/** The layers of the inside that are in it by then. Without a list all of them are. */
const INSIDE: Partial<Record<Built, readonly string[]>> = {
  frame: ['midframe'],
  // The shields stay off, so that the chips can be seen.
  board: ['midframe', 'cooling', 'board', 'battery', 'boxes', 'fan'],
};
export const isOpen = (built: Built) => built !== 'body';
/** Engineers still measure it, so cables hang out of it. */
export const isWired = (built: Built) => built === 'board' || built === 'screen';
/** Whether it has a front yet: screen, glass and everything in the edge. */
export const hasFront = (built: Built) => built === 'screen' || built === 'body';

/** Leaves of the inside only what is in the phone by then. A closed phone is left as it is. */
export function furnish(layers: Record<string, Object3D>, built: Built) {
  if (built === 'body') return;
  const list = INSIDE[built];
  for (const [name, layer] of Object.entries(layers)) layer.visible = !list || list.includes(name);
}
