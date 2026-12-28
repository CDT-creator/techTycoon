import type { Material } from '../../../design/catalog/types';
import type { Shelves } from '../../../design/days';
import { offered } from './offers';

/** The drawers of the sample cupboard, in the order they stand. */
export const KINDS = [
  { id: 'plastic', label: 'Plastic', looks: ['plastic', 'rubber'] },
  { id: 'metal', label: 'Metal', looks: ['metal'] },
  { id: 'glass', label: 'Glass', looks: ['glass'] },
  { id: 'ceramic', label: 'Ceramic', looks: ['ceramic'] },
  { id: 'leather', label: 'Leather', looks: ['leather'] },
  { id: 'cloth', label: 'Cloth', looks: ['fabric'] },
  { id: 'wood', label: 'Wood', looks: ['wood'] },
  { id: 'carbon', label: 'Carbon', looks: ['carbon'] },
] as const satisfies { id: string; label: string; looks: readonly Material['look'][] }[];
export type KindId = (typeof KINDS)[number]['id'];

export const kindOf = (m: Material): KindId =>
  KINDS.find((k) => (k.looks as readonly string[]).includes(m.look))!.id;

/** How it feels when it is picked up from a cold table. What spreads heat takes it from the hand. */
export function touchOf({ look, heat }: Material): { word: string; warmth: number } {
  if (heat >= 0.3) return { word: 'Cold', warmth: 0.12 };
  if (look === 'metal' || look === 'glass' || look === 'ceramic')
    return { word: 'Cool', warmth: 0.35 };
  if (look === 'plastic' || look === 'carbon') return { word: 'Mild', warmth: 0.6 };
  return { word: 'Warm', warmth: 0.9 };
}

/** What there is in each drawer. One in use always counts, or it could not be put back. */
export function drawersOf(materials: readonly Material[], shelves: Shelves, inUse: string) {
  const open = offered(materials, shelves, inUse);
  return KINDS.map((k) => ({ ...k, materials: open.filter((m) => kindOf(m) === k.id) })).filter(
    (k) => k.materials.length > 0,
  );
}
