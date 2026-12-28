import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import type { PhoneDesign } from '../../../design/types';

/** The few solid things on the rig, and the marks that it leaves on a phone. Lengths are centimetres. */
const stuffs = {
  steel: () => new MeshStandardMaterial({ color: 0xaab4b8, metalness: 0.9, roughness: 0.34 }),
  dark: () => new MeshStandardMaterial({ color: 0x23302f, metalness: 0.4, roughness: 0.55 }),
  rubber: () => new MeshStandardMaterial({ color: 0x2f7f72, metalness: 0, roughness: 0.82 }),
  stone: () => new MeshStandardMaterial({ color: 0x8f9a96, metalness: 0, roughness: 0.94 }),
  brass: () => new MeshStandardMaterial({ color: 0xd2a24c, metalness: 0.9, roughness: 0.3 }),
};
export type Stuff = keyof typeof stuffs;

export function part(shape: BufferGeometry, stuff: Stuff, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(shape, stuffs[stuff]());
  mesh.position.set(x, y, z);
  return mesh;
}
export const block = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
export const rod = (r: number, long: number, low = r) => new CylinderGeometry(r, low, long, 28);

/** A stone slab with a grain, for phones to meet. Its upper face lies at 0. */
export function slab(wide: number, deep: number): Group {
  const group = new Group();
  const c = document.createElement('canvas').getContext('2d')!;
  [c.canvas.width, c.canvas.height] = [256, 256];
  c.fillStyle = '#9aa5a1';
  c.fillRect(0, 0, 256, 256);
  let n = 7;
  const roll = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = roll() < 0.5 ? 'rgba(40,52,50,0.22)' : 'rgba(240,246,242,0.2)';
    c.fillRect(roll() * 256, roll() * 256, 1 + roll() * 2.4, 1 + roll() * 2.4);
  }
  const grain = new CanvasTexture(c.canvas);
  grain.colorSpace = SRGBColorSpace;
  const top = part(block(wide, 1.4, deep), 'stone', 0, -0.7, 0);
  (top.material as MeshStandardMaterial).map = grain;
  group.add(top, part(block(wide + 0.9, 0.9, deep + 0.9), 'dark', 0, -1.85, 0));
  return group;
}

/** A soft round shadow, as wide as 1, lying on a floor at 0. */
export function shadow(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const c = document.createElement('canvas').getContext('2d')!;
  [c.canvas.width, c.canvas.height] = [128, 128];
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      map: new CanvasTexture(c.canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

export interface Impact {
  /** In millimetres from the middle, as seen from the front. */
  x: number;
  y: number;
  /** How far beyond its limit it was, from 1. */
  strain: number;
}

/** What is left on a face of the phone: a web of cracks in glass, or white marks where it is plastic or metal. */
export function mark(
  design: PhoneDesign,
  face: 'front' | 'back',
  kind: 'cracks' | 'marks',
  at: Impact,
): Mesh {
  const { width, height, radius, thickness } = design.body;
  const sharp = 7;
  const c = document.createElement('canvas').getContext('2d')!;
  [c.canvas.width, c.canvas.height] = [width * sharp, height * sharp];
  c.scale(sharp, sharp);
  c.beginPath();
  c.roundRect(0.6, 0.6, width - 1.2, height - 1.2, Math.max(1, radius - 1));
  c.clip();
  // Seen from behind, left and right change places.
  c.translate(width / 2 + (face === 'front' ? at.x : -at.x), height / 2 - at.y);
  if (kind === 'cracks') web(c, at.strain, Math.max(width, height));
  else scuffs(c, at.strain);
  const texture = new CanvasTexture(c.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new Mesh(
    // In narrow strips, so that it can be bent with the phone.
    new PlaneGeometry(width, height, 1, 48),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  mesh.renderOrder = 6;
  mesh.position.z = (thickness / 2 + 0.16) * (face === 'front' ? 1 : -1);
  if (face === 'back') mesh.rotation.y = Math.PI;
  return mesh;
}

/** Lines that run out from the place it was hit, and shorter ones that join them near by. */
function web(c: CanvasRenderingContext2D, strain: number, far: number) {
  let n = 3;
  const roll = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const rays = Math.round(9 + Math.min(12, strain * 5));
  const reach = far * Math.min(1.5, 0.35 + strain * 0.5);
  const ends: [number, number][][] = [];
  for (let i = 0; i < rays; i++) {
    let angle = (i / rays) * Math.PI * 2 + roll() * 0.4;
    let [x, y] = [0, 0];
    const line: [number, number][] = [[0, 0]];
    const long = reach * (0.35 + roll() * 0.75);
    for (let gone = 0; gone < long;) {
      const step = 3 + roll() * 7;
      gone += step;
      angle += (roll() - 0.5) * 0.42;
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
      line.push([x, y]);
    }
    ends.push(line);
    draw(c, line, 0.3 + roll() * 0.18);
    // One in two splits on the way.
    if (roll() < 0.55 && line.length > 4) {
      const from = line[Math.floor(line.length / 2)]!;
      const turn = angle + (roll() < 0.5 ? 0.7 : -0.7);
      const go = long * 0.4;
      draw(c, [from, [from[0] + Math.cos(turn) * go, from[1] + Math.sin(turn) * go]], 0.22);
    }
  }
  for (const ring of [1, 2, 3])
    ends.forEach((line, i) => {
      const [a, b] = [line[ring], ends[(i + 1) % ends.length]![ring]];
      if (a && b && roll() < 0.72) draw(c, [a, b], 0.2);
    });
  c.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const [a, r] = [roll() * 7, roll() ** 2 * 7];
    c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 0.3 + roll() * 0.7, 0.3 + roll() * 0.5);
  }
}
function draw(c: CanvasRenderingContext2D, line: [number, number][], wide: number) {
  for (const [colour, off, w] of [
    ['rgba(0,0,0,0.5)', 0.16, wide],
    ['rgba(240,250,255,0.86)', 0, wide * 0.8],
  ] as const) {
    c.strokeStyle = colour;
    c.lineWidth = w;
    c.beginPath();
    for (const [x, y] of line) c.lineTo(x + off, y + off);
    c.stroke();
  }
}
function scuffs(c: CanvasRenderingContext2D, strain: number) {
  let n = 11;
  const roll = () => (n = (n * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  for (let i = 0; i < 26 + strain * 16; i++) {
    const [a, r] = [roll() * 7, roll() * (6 + strain * 5)];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    c.strokeStyle = roll() < 0.6 ? 'rgba(255,255,255,0.62)' : 'rgba(0,0,0,0.42)';
    c.lineWidth = 0.18 + roll() * 0.4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 1 + roll() * 3.4, y + roll() * 1.6 - 0.8);
    c.stroke();
  }
}

/** Frees what a prop or a mark holds. */
export function free(object: Object3D) {
  object.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    const material = o.material as Material & { map?: CanvasTexture };
    material.map?.dispose();
    material.dispose();
  });
}
