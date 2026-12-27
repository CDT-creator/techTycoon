import type { Mesh } from 'three';
import { edgeLayout, type EdgePart } from '../../design/layout';
import type { PhoneDesign, SideKey } from '../../design/types';
import type { BodyShape } from './shape';
import { LAMP, ring } from './marks';

/** The keys that a choice of side key puts on the stage. */
interface Shown {
  /** The side to stand on, or both when each has a key of its own. */
  side: 'left' | 'right' | 'both';
  /** What has to be in the picture. */
  keys: EdgePart[];
  /** The ones the choice is about. They are ringed. */
  chosen: EdgePart[];
}

/** Volume on the left, power on the right: the special key is shown beside its neighbour. */
const SIDES: Record<SideKey, Shown['side']> = {
  none: 'left',
  mute: 'left',
  action: 'left',
  camera: 'right',
  both: 'both',
};
const SPECIAL = ['mute', 'action', 'camera'];
const PLAIN = ['power', 'volumeUp', 'volumeDown'];

export function keysShown(design: PhoneDesign): Shown {
  const side = SIDES[design.details.sideKey];
  const keys = edgeLayout(design).parts.filter(
    (p) =>
      [...SPECIAL, ...PLAIN].includes(p.kind) &&
      (side === 'both' ? p.side === 'left' || p.side === 'right' : p.side === side),
  );
  return { side, keys, chosen: keys.filter((p) => SPECIAL.includes(p.kind)) };
}

/** The key with the fingerprint reader in it. */
export function readerKey(design: PhoneDesign): Shown {
  const keys = edgeLayout(design).parts.filter((p) => p.kind === 'power');
  return { side: keys[0]?.side === 'left' ? 'left' : 'right', keys, chosen: keys };
}

/** Lines of light round the chosen keys. */
export function ringsOf({ side, chosen }: Shown, { width }: BodyShape): Mesh[] {
  return chosen.map((key) => {
    const x = (key.side === 'left' ? -1 : 1) * (width / 2);
    if (side === 'both')
      // Seen from the front, where a key is only a sliver at the edge.
      return ring({ x, y: key.at, z: 0, w: 5, h: key.length + 3 }, LAMP, { gap: 0.5, line: 0.9 });
    const mesh = ring({ x: x * 1.012, y: key.at, z: 0, w: key.width + 0.8, h: key.length + 0.8 });
    mesh.rotation.y = Math.PI / 2;
    return mesh;
  });
}
