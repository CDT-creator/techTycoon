import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  type Object3D,
} from 'three';
import { catalog, pick } from '../../design/catalog';
import { frontLayout, notchEdge, screenBox } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import { surface } from '../surface';
import { assemble, box, glassParts, loft, moved, part, solidParts } from './camera';
import { frontCamera, sensor } from './details';
import { screenTexture } from './screenPicture';
import { type BodyShape, insetAt } from './shape';

export { paintWallpaper } from './screenPapers';
export { asUsual, bareScreen, putOnScreen, type Show } from './screenPicture';

/** The lit area. Follows the curve of the glass, so waterfall edges work. */
function screenGeometry(design: PhoneDesign, shape: BodyShape): BufferGeometry {
  const { width: w, height: h, radius: r, y: cy } = screenBox(design);
  // Rows and columns bunch up towards the edges, where the glass bends.
  const bends = [0, 0.35, 0.8, 1.4, 2.1, 3, 4, 5.2, 7];
  const arc = Array.from(
    { length: 11 },
    (_, i) => r * (1 - Math.sin((i / 10) * (Math.PI / 2)) ** 0.8),
  );
  const rows = [...bends, ...arc, h / 2]
    .filter((d) => d <= h / 2)
    .sort((p, q) => p - q)
    .filter((d, i, all) => !i || d - all[i - 1]! > 0.04);
  const heights = [
    ...rows.map((d) => h / 2 - d),
    ...rows
      .slice(0, -1)
      .reverse()
      .map((d) => d - h / 2),
  ];
  const halfAt = (y: number) => {
    const into = Math.min(1, Math.max(0, (Math.abs(y) - (h / 2 - r)) / r));
    return w / 2 - r + r * (1 - into ** 2.5) ** 0.4;
  };
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const across = bends.length * 2 + 1;
  heights.forEach((y, row) => {
    const half = halfAt(y);
    for (let i = 0; i < across; i++) {
      const fromEdge = Math.min(half, bends[Math.min(i, across - 1 - i)] ?? half);
      const x = i < bends.length ? fromEdge - half : half - fromEdge;
      const z = shape.frontZ(insetAt(x, y + cy, shape.width, shape.height, shape.radius));
      position.push(x, y + cy, z + 0.03);
      uv.push(x / w + 0.5, y / h + 0.5);
      if (!row || !i) continue;
      const at = row * across + i;
      index.push(at - across - 1, at - 1, at, at - across - 1, at, at - across);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Brighter panels look brighter, within what a picture of a phone can show. 500 nits is about 0.9. */
const glowOf = (nits: number) => 0.62 + 0.39 * Math.log10(Math.max(nits, 100) / 100);

function panelMaterial(design: PhoneDesign, on: boolean): MeshPhysicalMaterial {
  const { kind } = pick(catalog.panels, design.display.panel);
  const m = new MeshPhysicalMaterial({
    // Switched off, an LCD is a dark grey sheet; an OLED is as black as its border.
    color: kind === 'lcd' ? 0x0f1013 : 0x030304,
    roughness: kind === 'lcd' ? 0.3 : 0.12,
    specularIntensity: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
  if (!on) return m;
  m.emissive.set(0xffffff);
  m.emissiveMap = screenTexture(design);
  // The base would add a second reflection under the clear coat and turn black to grey.
  m.specularIntensity = 0;
  return m;
}

/** How bright a lit screen is. Quick enough for every step of a dial. */
export function lightScreen(screen: Object3D, design: PhoneDesign) {
  const lit = screen.children[0] as Mesh<BufferGeometry, MeshPhysicalMaterial>;
  lit.userData.screenOf = design;
  lit.material.emissiveIntensity = glowOf(design.display.brightness);
}

/** Glass over a notch, in the colour of the front. Follows the curve of the screen. */
function notchPatch(design: PhoneDesign, shape: BodyShape): Mesh | null {
  const edge = notchEdge(design);
  if (!edge) return null;
  const top = edge[0]![1] + 0.6;
  const rows = 5;
  const position: number[] = [];
  const index: number[] = [];
  edge.forEach(([x, low], i) => {
    for (let r = 0; r <= rows; r++) {
      const y = low + ((top - low) * r) / rows;
      position.push(
        x,
        y,
        shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.05,
      );
    }
    if (!i) return;
    const [a, b] = [(i - 1) * (rows + 1), i * (rows + 1)];
    for (let r = 0; r < rows; r++) index.push(a + r, b + r, b + r + 1, a + r, b + r + 1, a + r + 1);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new Mesh(g, surface('glass', 'gloss', design.front.colour));
}

let hidden: MeshBasicMaterial | null = null;

/** Cameras and sensors that look out through the screen. */
function cutoutParts(design: PhoneDesign, shape: BodyShape): Mesh[] {
  const { cutout: kind } = design.display;
  const { cutout, selfie, sensors } = frontLayout(design);
  const at = (x: number, y: number) =>
    shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.05;
  if (kind === 'under' && selfie) {
    // Only a faint patch shows where the pixels are spaced out over the camera.
    if (!hidden) {
      hidden = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.1 });
      hidden.userData.shared = true;
    }
    const g = loft(
      box(selfie.r * 2, selfie.r * 2, selfie.r, 8),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { cap: true },
    );
    return [new Mesh(g.translate(selfie.x, selfie.y, at(selfie.x, selfie.y)), hidden)];
  }
  if (!cutout) return [];
  const solids: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  if (!notchEdge(design)) {
    const hole = loft(
      box(cutout.width, cutout.height, cutout.radius, 12),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { cap: true },
    );
    solids.push(
      part(hole.translate(cutout.x, cutout.y, at(cutout.x, cutout.y)), {
        colour: 0x020203,
        rough: 0.1,
      }),
    );
  }
  if (selfie) {
    const camera = frontCamera(selfie.r, design.front.selfie);
    const z = at(selfie.x, selfie.y) + 0.01;
    camera.solids.forEach((g) => solids.push(moved(g, selfie.x, selfie.y, z)));
    camera.glass.forEach((g) => glass.push(moved(g, selfie.x, selfie.y, z)));
  }
  for (const { x, y, r } of sensors) solids.push(...sensor(x, y, r, at(x, y) + 0.01));
  const shine = assemble(glass, glassParts);
  if (shine) shine.renderOrder = 1;
  return [assemble(solids, solidParts), shine].filter((m) => m !== null);
}

/** The screen and whatever looks out through it, seen from the front. */
export function buildScreen(design: PhoneDesign, shape: BodyShape, on: boolean): Group {
  const group = new Group();
  const lit = new Mesh(screenGeometry(design, shape), panelMaterial(design, on));
  lit.userData.screenOf = design;
  group.add(lit);
  const notch = notchPatch(design, shape);
  if (notch) group.add(notch);
  const parts = cutoutParts(design, shape);
  if (parts.length) group.add(...parts);
  return group;
}
