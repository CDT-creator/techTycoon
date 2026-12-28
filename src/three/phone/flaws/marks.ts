import {
  type BufferGeometry,
  CanvasTexture,
  type ColorRepresentation,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { random } from '../../grain';
import { solid } from '../../solid';
import type { BodyShape } from '../shape';

/** The small things that faults are made of. All lengths in millimetres. */

/** Paint, dust and splinters: dull, and lying on something. */
export const dull = (color: ColorRepresentation, roughness = 0.8) =>
  new MeshStandardMaterial({
    color,
    roughness,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

/** An uneven patch with so many corners, about its own middle. */
export function patch(radius: number, corners: number, next: () => number): Shape {
  return new Shape(
    Array.from({ length: corners }, (_, i) => {
      const [angle, r] = [(i / corners) * Math.PI * 2, radius * (0.55 + 0.6 * next())];
      return new Vector2(Math.cos(angle) * r, Math.sin(angle) * r);
    }),
  );
}

interface Scattered {
  count: number;
  seed: number;
  /** A place for one of them, from two numbers between 0 and 1. */
  place(a: number, b: number): { x: number; y: number; z: number };
  /** From the smallest to the largest. */
  size: [number, number];
}

/** Flecks of dust, or splinters, each a little different. */
export function flecks(p: Scattered, corners: number): BufferGeometry {
  const next = random(p.seed);
  return mergeGeometries(
    Array.from({ length: p.count }, () => {
      const { x, y, z } = p.place(next(), next());
      const r = p.size[0] + (p.size[1] - p.size[0]) * next() ** 2;
      return new ShapeGeometry(patch(r, corners, next)).translate(x, y, z);
    }),
  );
}

/** Something painted on a flat square: mist, or a finger. */
export function painted(
  width: number,
  height: number,
  opacity: number,
  paint: (c: CanvasRenderingContext2D, size: number) => void,
): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  paint(canvas.getContext('2d')!, 512);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const look = new MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false });
  const mesh = new Mesh(new PlaneGeometry(width, height), look);
  mesh.renderOrder = 3;
  return mesh;
}

/** What is seen in a gap that should not be there: the dark between two parts, all round the phone. */
export function darkness(shape: BodyShape, from: number, to: number): Mesh {
  const { width, height, radius } = shape;
  const profile = [
    { inset: 0.75, z: from },
    { inset: 0.75, z: to },
  ];
  return new Mesh(
    solid({ width, height, radius, profile, capFront: true, capBack: true }),
    new MeshStandardMaterial({ color: '#070708', roughness: 0.9 }),
  );
}
