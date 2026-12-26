import { type BufferGeometry, Group, type Material, Mesh, type Object3D } from 'three';
import type { BoxDesign } from '../../design/types';
import type { BoxSize } from './size';
import type { Prints, Skin } from './skin';

type Vec = [number, number, number];

/** A sticker across a seam. Its lower half stays on what `holder` moves. */
export interface StickerSpot {
  at: Vec;
  /** Which way the surface looks, and the direction across the seam. */
  face: Vec;
  up: Vec;
  /** The upper half folds over an edge and lies on the surface facing this way. */
  over?: Vec;
  /** How far the upper surface stands above the lower one. */
  step?: number;
  /** How far below the seam the surface ends. What is left of the sticker goes underneath. */
  ends?: number;
  /** Radius of a round box. */
  round?: number;
}

/**
 * One way of building a box. Everything is in box space: the front faces +Z, the
 * top is +Y and the middle is the origin. When the box lies down, +Z is up.
 */
export interface Carton {
  group: Group;
  prints: Prints;
  /** The middle of the phone at rest, inside whatever carries it. */
  seat: Group;
  /** The floor of the layer under the phone. */
  den: Group;
  /** Lies down on its back to open, or stays standing. */
  lies: boolean;
  sticker: { holder: Group; spots: StickerSpot[] };
  /** The part that carries the message. */
  message: Object3D;
  /** Out of sight while the box is shut, so not drawn. */
  hidden: Object3D[];
  /** Things that throw their own shadow on the table. */
  casters: Object3D[];
  /** How far light has got into the base, from the near edge to the far one. */
  lit(open: number): number;
  /** `open` moves the lid or cover; `lift` raises the tray so things can come out. */
  pose(open: number, lift: number): void;
  /** Height of what ends up standing behind the phone, in centimetres. */
  behind: number;
  /** How far that reaches back from the far end of the phone. */
  deep: number;
}

export type Builder = (size: BoxSize, box: BoxDesign, paper: Skin['paper']) => Carton;

export const mesh = (g: BufferGeometry, ...m: Material[]) =>
  new Mesh(g, m.length === 1 ? m[0]! : m);

export function groupOf(...children: (Group | Mesh)[]): Group {
  const g = new Group();
  if (children.length) g.add(...children);
  return g;
}

/**
 * Stands a lid behind the base with its inside towards the viewer. `h` and
 * `depth` are the lid's own, with its face at z = 0. Returns where the middle of
 * its face goes; the turn is about X.
 */
export function standBehind(size: BoxSize, h: number, depth: number, lean = 0.1, gap = 0.7) {
  const turn = -Math.PI / 2 - lean;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const corners = [
    [h / 2, 0],
    [h / 2, -depth],
    [-h / 2, -depth],
  ].map(([y, z]) => ({ y: y! * c - z! * s, z: y! * s + z! * c }));
  const lowest = Math.min(...corners.map((p) => p.z));
  const nearest = Math.min(...corners.map((p) => p.y));
  return { y: size.h / 2 + gap - nearest, z: -size.d / 2 - lowest, turn };
}
