import {
  type BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  SRGBColorSpace,
} from 'three';
import type { Circle, Plate } from '../../design/layout';
import type { Hex } from '../../design/types';
import { box, circle, DARK, loft, moved, part } from './camera';

/** Two things a camera of the first years may have beside its lens. Heights are above its housing. */

/** The rail a cover runs in, and the cover itself, slid open to the far end. */
export function slidingCover(
  rail: Plate,
  lid: Circle,
  z: number,
  colour: Hex,
  ring: Hex,
): BufferGeometry[] {
  const track = loft(
    box(rail.width - 1.5, rail.height - 1.5, rail.radius - 0.75, 14),
    [
      { inset: 0, z: z + 0.02 },
      { inset: 0.01, z: z + 0.02 },
    ],
    { cap: true },
  );
  const cover = loft(
    circle(lid.r, 72),
    [
      { inset: 0, z: z - 0.05 },
      { inset: 0, z: z + 0.5 },
      { inset: 0.16, z: z + 0.76 },
      { inset: 0.55, z: z + 0.86 },
      { inset: lid.r * 0.7, z: z + 0.78 },
    ],
    { cap: true },
  );
  // Something for the thumb to push against.
  const ribs = [-1, 0, 1].map((i) => {
    const rib = loft(
      box(0.55, lid.r * (i ? 0.95 : 1.25), 0.27, 4),
      [
        { inset: 0, z: z + 0.7 },
        { inset: 0.04, z: z + 0.98 },
        { inset: 0.18, z: z + 1.06 },
      ],
      { cap: true },
    );
    return moved(part(rib, { colour: ring, rough: 0.2, metal: 1 }), lid.x + i * 1.5, lid.y, 0);
  });
  return [
    moved(part(track, { ...DARK, rough: 0.45 }), rail.x, rail.y, 0),
    moved(part(cover, { colour, rough: 0.3 }), lid.x, lid.y, 0),
    ...ribs,
  ];
}

/** Width and height of the window of a xenon flash, for the circle it is given. */
export const xenonWindow = ({ r }: Pick<Circle, 'r'>) => ({ width: r * 1.94, height: r * 1.24 });

let material: MeshPhysicalMaterial | null = null;
/** A glass tube in front of a bent mirror, seen through fine ribs. */
function tube(): MeshPhysicalMaterial {
  if (material) return material;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 164;
  const c = canvas.getContext('2d')!;
  const mirror = c.createLinearGradient(0, 0, 0, 164);
  mirror.addColorStop(0, '#8d9198');
  mirror.addColorStop(0.3, '#f4f5f6');
  mirror.addColorStop(0.5, '#b3b7bd');
  mirror.addColorStop(0.72, '#fafafa');
  mirror.addColorStop(1, '#7b7f86');
  c.fillStyle = mirror;
  c.fillRect(0, 0, 256, 164);
  const gas = c.createLinearGradient(0, 68, 0, 96);
  gas.addColorStop(0, 'rgba(255,255,255,0.9)');
  gas.addColorStop(0.5, 'rgba(214,226,246,0.95)');
  gas.addColorStop(1, 'rgba(120,130,150,0.9)');
  c.fillStyle = gas;
  c.fillRect(22, 68, 212, 28);
  c.fillStyle = '#5c6068';
  for (const x of [12, 228]) c.fillRect(x, 64, 16, 36);
  c.fillStyle = 'rgba(40,44,52,0.12)';
  for (let x = 0; x < 256; x += 8) c.fillRect(x, 0, 2, 164);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  material = new MeshPhysicalMaterial({
    map,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
  material.userData.shared = true;
  return material;
}

/** A window with a real flash tube behind it, as on a camera. */
export function xenonFlash(at: Circle, z: number, ring: Hex): { rim: BufferGeometry; pane: Mesh } {
  const { width, height } = xenonWindow(at);
  const outline = box(width, height, 0.8, 6);
  const rim = loft(outline, [
    { inset: 0, z: z - 2 },
    { inset: 0, z: z + 0.06, sharp: true },
    { inset: 0.1, z: z + 0.16, sharp: true },
    { inset: 0.26, z: z + 0.16, sharp: true },
    { inset: 0.34, z },
  ]);
  const face = loft(
    box(width - 0.56, height - 0.56, 0.55, 5),
    [
      { inset: 0, z: z + 0.04 },
      { inset: 0.06, z: z + 0.1 },
    ],
    { cap: true },
  );
  const points = face.getAttribute('position');
  const uv: number[] = [];
  for (let i = 0; i < points.count; i++)
    uv.push(points.getX(i) / width + 0.5, points.getY(i) / height + 0.5);
  face.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return {
    rim: moved(part(rim, { colour: ring, rough: 0.25, metal: 1 }), at.x, at.y, 0),
    pane: new Mesh(face.translate(at.x, at.y, 0), tube()),
  };
}
