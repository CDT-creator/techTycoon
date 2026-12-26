import {
  CanvasTexture,
  Euler,
  Group,
  type InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Company, PhoneDesign } from '../../../design/types';
import { grain } from '../../grain';
import { fontReady } from '../../logo';
import { luminance } from '../colour';
import { blots } from '../gloom';
import { type ItemSize, itemSize, laidOut, packed, type Spot } from '../layout';
import { heavy, hop, span } from '../motion';
import { Sheet } from '../sheet';
import type { BoxSize } from '../size';
import { familyOf, makeItem } from './builders';
import { SHEET, type Stuff } from './parts';
import { drawPrints } from './prints';

const FLAT = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));

/** Everything in the box besides the phone: packed under it, or laid out in front. */
export class Contents {
  readonly group = new Group();
  /** How far the things reach once laid out, in centimetres. */
  depth = 0;
  width = 0;

  private readonly sheet = new Sheet();
  private readonly print = new CanvasTexture(this.sheet.canvas);
  private readonly materials: Record<Stuff, MeshPhysicalMaterial>;
  private items: { holder: Group; size: ItemSize; from: Spot; to: Spot }[] = [];
  /** One set for solid things, a fainter one for loops of cord. */
  private shadows: InstancedMesh[] = [];
  private built = '';
  private printed = '';

  constructor() {
    this.print.colorSpace = SRGBColorSpace;
    this.print.anisotropy = 8;
    const coloured = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) =>
      new MeshPhysicalMaterial({ vertexColors: true, ...p });
    this.materials = {
      plastic: coloured({ roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
      metal: coloured({ metalness: 1, roughness: 0.24 }),
      paper: coloured({ roughness: 0.62, map: this.print }),
      cloth: coloured({
        roughness: 0.95,
        sheen: 0.5,
        sheenRoughness: 0.5,
        side: 2,
        normalMap: grain('weave').normal,
      }),
      leather: coloured({ roughness: 0.6, normalMap: grain('leather').normal }),
      clear: coloured({
        roughness: 0.06,
        clearcoat: 1,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: 2,
      }),
    };
    for (const m of [this.materials.paper, this.materials.plastic]) m.color.setScalar(0.86);
  }

  update(d: PhoneDesign, company: Company, size: BoxSize, behind: number) {
    const family = familyOf(d, luminance(d.box.colour) > 0.18);
    const print = JSON.stringify([
      company,
      d.name,
      d.body.width,
      d.body.height,
      d.body.radius,
      d.year,
      fontReady(),
    ]);
    if (print !== this.printed) {
      this.printed = print;
      if (this.sheet.resize(SHEET, SHEET)) this.print.dispose();
      drawPrints(this.sheet, d, company);
      this.print.needsUpdate = true;
    }
    const { contents } = d.box;
    const key = JSON.stringify([contents, d.body, size.inner, family, behind]);
    if (key === this.built) return;
    this.built = key;
    this.clear();
    const sizes = contents.map((id) => itemSize(id, d));
    const from = packed(sizes, size.inner);
    // The opened box is seen from above at about 45 degrees, so heights count for less.
    const out = laidOut(sizes, (size.h + behind) * 0.72);
    this.depth = out.depth;
    this.width = out.width;
    this.items = contents.map((id, i) => {
      const holder = makeItem(id, d, company, family).build(this.materials);
      this.group.add(holder);
      return { holder, size: sizes[i]!, from: from[i]!, to: out.spots[i]! };
    });
    if (sizes.length) {
      this.shadows = [blots(sizes.length, 0.27), blots(sizes.length, 0.1)];
      this.group.add(...this.shadows);
    }
  }

  /**
   * `t` runs from packed to laid out, one thing after another. `den` is where the
   * packed layer is now; `floor` and `front` are the table and the line the first row starts at.
   */
  place(t: number, den: { position: Vector3; turn: Quaternion }, floor: number, front: number) {
    this.group.visible = t > 0;
    // Unseen things still count towards the size of the subject, so they are made tiny.
    this.group.scale.setScalar(t > 0 ? 1 : 0.001);
    if (t === 0) return;
    const each = 0.55;
    const gap = this.items.length > 1 ? (1 - each) / (this.items.length - 1) : 0;
    this.items.forEach(({ holder, size, from, to }, i) => {
      const own = span(t, i * gap, i * gap + each);
      const go = heavy(own, 2.4);
      const start = new Vector3(from.x, from.y, from.z).applyQuaternion(den.turn).add(den.position);
      const end = new Vector3(to.x, floor + to.z + 0.01, front - to.y);
      holder.position.copy(start).lerp(end, go);
      holder.position.y += hop(go) * 4.2;
      const flat = new Quaternion().setFromEuler(new Euler(0, 0, to.turn)).premultiply(FLAT);
      holder.quaternion.copy(den.turn).slerp(flat, go);
      const dark = go > 0.6 ? (go - 0.6) / 0.4 : 0;
      const under = new Vector3(to.x + 0.06, floor + 0.005 + i * 0.0004, front - to.y + 0.1);
      this.shadows.forEach((shadow, k) => {
        const mine = (size.open ? 1 : 0) === k ? dark : 0;
        const reach = new Vector3((size.w + 0.9) * mine, (size.h + 0.9) * mine, 1);
        shadow.setMatrixAt(i, new Matrix4().compose(under, flat, reach));
      });
    });
    for (const shadow of this.shadows) shadow.instanceMatrix.needsUpdate = true;
  }

  private clear() {
    this.group.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    for (const shadow of this.shadows) {
      (shadow.material as MeshPhysicalMaterial).dispose();
      shadow.dispose();
    }
    this.shadows = [];
    this.group.clear();
    this.items = [];
  }

  dispose() {
    this.clear();
    this.print.dispose();
    for (const m of Object.values(this.materials)) m.dispose();
  }
}
