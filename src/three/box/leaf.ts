import { Group } from 'three';
import { mesh } from './carton';
import { panel } from './shell';
import type { Skin } from './skin';

/**
 * A short card over the top of the phone, hinged at the far end, with the
 * message on its underside. For boxes that have no lid to print it in.
 */
export function makeLeaf(paper: Skin['paper'], w: number, h: number) {
  const hinge = new Group();
  const card = mesh(panel(w, h, 0.05, 0.25), paper.inner, paper.edge, paper.note);
  card.position.y = -h / 2;
  hinge.add(card);
  return {
    hinge,
    /** 0 lying over the phone, 1 standing up behind it. */
    pose(t: number) {
      hinge.rotation.x = -t * (Math.PI / 2 + 0.22);
    },
  };
}
