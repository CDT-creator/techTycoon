import { Group, Mesh } from 'three';
import type { Company, PhoneDesign } from '../../design/types';
import { solid } from '../solid';
import { dome, grainFlat } from '../surface';
import { buildBrand } from './brand';
import { assemble, box, loft, part, type PartLook, type Ring, solidParts } from './camera';
import { backMaterial } from './pattern';
import { type BodyShape, insetAt } from './shape';

/** The back of the phone with its pattern, logo and print, seen from behind: +X right, +Z out. */
export function buildBack(design: PhoneDesign, shape: BodyShape, company: Company | null): Group {
  const g = new Group();
  const brand = buildBrand(design, shape, company);
  brand.position.z = shape.half;
  g.add(new Mesh(backPanel(shape), backMaterial(design)), brand);
  if (design.details.openBack) g.add(lidMarks(shape));
  return g;
}

export function backPanel(shape: BodyShape) {
  const { width, height, radius } = shape;
  const profile = shape.back.map((p) => ({ ...p, z: -p.z })).reverse();
  return dome(grainFlat(solid({ width, height, radius, profile, capFront: true, capBack: true })));
}

const SEAM: PartLook = { colour: 0x0a0a0b, rough: 0.8, light: 0.5 };
/** How far from the edge of the phone the lid ends, in mm. */
const LID = 1.7;

/** What gives a back away that comes off: a seam all the way round, and a notch for a thumbnail. */
export function lidMarks(shape: BodyShape): Mesh {
  const { width, height, radius } = shape;
  /** Lies on the back, however that is curved. */
  const flat = (ring: Ring, from: number, to: number, y = 0, cap = false) =>
    part(
      loft(
        ring,
        [
          { inset: from, z: 0 },
          { inset: to, z: 0 },
        ],
        {
          cap,
          bend: (px, py) => 0.02 - shape.backZ(insetAt(px, py + y, width, height, radius)),
        },
      ).translate(0, y, 0),
      SEAM,
    );
  return assemble(
    [
      flat(box(width, height, radius, 16), LID, LID + 0.2),
      flat(box(8.5, 1.7, 0.85, 8), 0, 0.02, LID + 1.4 - height / 2, true),
    ],
    solidParts,
  )!;
}
