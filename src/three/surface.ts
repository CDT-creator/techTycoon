import { Color, MeshPhysicalMaterial, type MeshPhysicalMaterialParameters } from 'three';
import type { Finish, Hex } from '../design/types';

/** Broad families a catalogue material can belong to. */
export type Look =
  | 'plastic'
  | 'metal'
  | 'glass'
  | 'ceramic'
  | 'leather'
  | 'wood'
  | 'carbon'
  | 'fabric'
  | 'rubber';

const ROUGH: Record<Finish, number> = {
  matte: 0.55,
  satin: 0.34,
  brushed: 0.38,
  gloss: 0.12,
  polished: 0.06,
};

/** A physically based material for a look, finish and colour. */
export function surface(look: Look, finish: Finish, colour: Hex): MeshPhysicalMaterial {
  const p: MeshPhysicalMaterialParameters = { color: new Color(colour), roughness: ROUGH[finish] };
  if (look === 'metal') p.metalness = 1;
  if (look === 'glass' || look === 'ceramic') {
    p.clearcoat = finish === 'matte' ? 0.25 : 1;
    p.clearcoatRoughness = finish === 'matte' ? 0.4 : 0.03;
  }
  if (finish === 'brushed') p.anisotropy = 0.7;
  return new MeshPhysicalMaterial(p);
}
