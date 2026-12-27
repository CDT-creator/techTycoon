import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  type ColorRepresentation,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from 'three';

/** Light on the parts of a phone that a page of the lab is about. All lengths in millimetres. */

/** Where a part lies: the middle of the face that is looked at, and its size. */
export interface Place {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
}

/** The colour of a mark on a part that is not warm. */
export const LAMP = '#ffb84a';

/** From a dark red with the back at 30 degrees to orange at 46. */
const COOL = new Color('#8c1408');
const HOT = new Color('#ff8a24');
const heatOf = (skin: number) => Math.min(1, Math.max(0, (skin - 30) / 16));
export const warmth = (skin: number) => COOL.clone().lerp(HOT, heatOf(skin));

let glow: CanvasTexture | null = null;
function glowMap(): CanvasTexture {
  if (glow) return glow;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  glow = new CanvasTexture(canvas);
  glow.colorSpace = SRGBColorSpace;
  glow.userData.shared = true;
  return glow;
}

/**
 * The warmth of a part, as it would look through a heat camera: brighter and wider as it
 * gets hotter, and `spread` as far as what lies under it carries it.
 */
export function ember({ x, y, z, w, h }: Place, skin: number, spread = 1, strength = 1): Mesh {
  const heat = heatOf(skin);
  const size = (2.1 + heat * 1.7) * spread;
  const mesh = new Mesh(
    new PlaneGeometry(w * size, h * size),
    new MeshBasicMaterial({
      map: glowMap(),
      color: warmth(skin),
      opacity: (0.45 + heat * 0.55) * strength,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  mesh.position.set(x, y, z);
  mesh.renderOrder = 3;
  return mesh;
}

/** A thin line of light round a part, `gap` clear of it. */
export function ring(
  { x, y, z, w, h }: Place,
  color: ColorRepresentation = LAMP,
  { gap = 0.5, line = 0.45 } = {},
): Mesh {
  const box = <T extends Path>(path: T, by: number): T => {
    const [a, b] = [w / 2 + by, h / 2 + by];
    path.moveTo(-a, -b).lineTo(a, -b).lineTo(a, b).lineTo(-a, b).closePath();
    return path;
  };
  const shape = box(new Shape(), gap + line);
  shape.holes.push(box(new Path(), gap));
  const mesh = new Mesh(
    new ShapeGeometry(shape),
    new MeshBasicMaterial({ color, side: DoubleSide, toneMapped: false }),
  );
  mesh.position.set(x, y, z);
  return mesh;
}

/** Puts other marks in a group, and lets the old ones go. */
export function remark(group: Group, marks: Mesh[]) {
  for (const old of group.children as Mesh[]) old.geometry.dispose();
  group.clear();
  // Three.js minds being given nothing at all.
  if (marks.length) group.add(...marks);
}
