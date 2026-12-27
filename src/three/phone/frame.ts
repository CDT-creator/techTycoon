import { Mesh } from 'three';
import { catalog, pick } from '../../design/catalog';
import type { PhoneDesign } from '../../design/types';
import { solid } from '../solid';
import { grainRound, materialFor } from '../surface';
import type { BodyShape } from './shape';

/** The band round the edge. Cut edges are polished, whatever the rest is like. */
export function buildFrame({ frame }: PhoneDesign, shape: BodyShape): Mesh {
  const { width, height, radius } = shape;
  // Closed on the inside too, for when the phone is apart. `showWall` hides that last strip.
  const profile = [...shape.frame, shape.frame[0]!];
  const g = grainRound(solid({ width, height, radius, profile }), width, height, radius);
  const material = pick(catalog.frames, frame.material);
  const main = materialFor(material, frame.finish, frame.colour);
  const stretch = g.getIndex()!.count / (profile.length - 1);
  g.userData.outside = stretch * (profile.length - 2);
  if (!shape.cuts.length) return new Mesh(g, main);
  for (let i = 0; i < profile.length - 1; i++)
    g.addGroup(i * stretch, stretch, shape.cuts.includes(i) ? 1 : 0);
  return new Mesh(g, [main, materialFor(material, 'polished', frame.colour)]);
}

/**
 * The inner wall touches the front and the back. Seen edge on, it would flicker
 * through them, so it is only drawn when the inside can be seen.
 */
export function showWall({ geometry }: Mesh, on: boolean) {
  geometry.setDrawRange(0, on ? Infinity : geometry.userData.outside);
}
