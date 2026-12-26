import { Group, Mesh } from 'three';
import type { Company, PhoneDesign } from '../../design/types';
import { solid } from '../solid';
import { dome, grainFlat } from '../surface';
import { buildBrand } from './brand';
import { backMaterial } from './pattern';
import type { BodyShape } from './shape';

/** The back of the phone with its pattern, logo and print, seen from behind: +X right, +Z out. */
export function buildBack(design: PhoneDesign, shape: BodyShape, company: Company | null): Group {
  const g = new Group();
  const brand = buildBrand(design, shape, company);
  brand.position.z = shape.half;
  g.add(new Mesh(backPanel(shape), backMaterial(design)), brand);
  return g;
}

export function backPanel(shape: BodyShape) {
  const { width, height, radius } = shape;
  const profile = shape.back.map((p) => ({ ...p, z: -p.z })).reverse();
  return dome(grainFlat(solid({ width, height, radius, profile, capFront: true, capBack: true })));
}
