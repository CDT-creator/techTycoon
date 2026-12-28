import {
  Box3,
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { Company, PhoneDesign } from '../../../design/types';
import { Shadow } from '../../../three/box/gloom';
import type { BoxModel } from '../../../three/box/model';
import { boxSize } from '../../../three/box/size';
import { frame } from '../../../three/box/view';
import type { View } from '../../../three/studio';
import { cartonSide } from './cartonPaper';
import { CARTON, cartonsFor, FOOTPRINT, heightOf, lotFor, placeOf } from './stack';

/** Seconds a carton takes to come down, and from how high. */
const FALL = 0.3;
const FROM = 9;
/** Seconds between one carton and the next. A large order does not take longer than this for all. */
const APART = 0.05;
const ALL = 0.9;

/** Centimetres from the middle of the pile to the middle of the box. */
const ASIDE = 5;
/** The lamp of the studio stands close, for one phone. A whole pile has to be made smaller to be lit evenly. */
const SMALLER = 0.6;

const UP = new Vector3(0, 1, 0);
const TONES = ['#ffffff', '#f1e6d6', '#e8dac6', '#f8f1e6'].map((c) => new Color(c));

/** The box of the phone with the order behind it: a carton for every thousand phones or so. */
export class Pile {
  readonly group = new Group();
  private readonly mesh: InstancedMesh;
  private readonly shadows = [new Shadow(), new Shadow()] as const;
  private readonly ground: number;
  private readonly behind: number;
  private readonly lot: number;
  private readonly most: number;
  /** For each carton how far it has come: 0 not there, 1 in its place. */
  private readonly come: Float32Array;
  private wanted = 0;
  private pace = APART;
  private next = 0;

  constructor(
    private readonly box: BoxModel,
    design: PhoneDesign,
    company: Company | null,
    most: number,
  ) {
    const { w, h, d } = boxSize(design);
    this.ground = -h / 2;
    this.behind = -d / 2 - 1.6 - FOOTPRINT.z / 2;
    this.lot = lotFor(most);
    this.most = cartonsFor(most, this.lot);
    this.come = new Float32Array(this.most);
    const paper = (side: Parameters<typeof cartonSide>[0]) =>
      new MeshStandardMaterial({ map: cartonSide(side, company, design.name), roughness: 0.92 });
    const [front, top, end] = [paper('front'), paper('top'), paper('end')];
    // In the order of the sides of a box in Three.js: right, left, top, bottom, front, back.
    this.mesh = new InstancedMesh(
      new BoxGeometry(CARTON.x, CARTON.y, CARTON.z),
      [end, end, top, top, front, front],
      this.most,
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.most; i++) this.mesh.setColorAt(i, TONES[(i * 5) % TONES.length]!);
    this.group.add(box.group, this.mesh, ...this.shadows.map((s) => s.mesh));
    this.group.scale.setScalar(SMALLER);
    // A little to the left, so that the pile is seen to grow beside it.
    box.group.position.x = -ASIDE;
    // Turned to the camera, or its lid would only shine.
    box.group.rotation.y = 0.3;
    this.shadows[0].place(-ASIDE, this.ground + 0.02, 0, w, d, 0.5, 0.9);
    this.lay();
  }

  /** The order as it is now. Cartons come down one after another, or go again. */
  set units(units: number) {
    const cartons = Math.min(this.most, cartonsFor(units, this.lot));
    if (cartons === this.wanted) return;
    this.pace = Math.min(APART, ALL / Math.abs(cartons - this.wanted));
    this.wanted = cartons;
    this.group.userData.redraw?.();
  }

  get phonesInOne() {
    return this.lot;
  }

  /** Where the whole of the largest order can be seen, so that the picture stands still under the dial. */
  view(): View {
    const { x, z } = FOOTPRINT;
    const top = this.ground + heightOf(this.most);
    const space = new Box3(
      new Vector3(-x / 2 - 1, this.ground, this.behind - z / 2),
      new Vector3(x / 2, Math.max(top, -this.ground), -this.ground * 0.3),
    );
    space.min.multiplyScalar(SMALLER);
    space.max.multiplyScalar(SMALLER);
    return frame(space, 0.42, 0.2, 1.06);
  }

  tick = (dt: number): boolean => {
    const boxed = this.box.tick(dt);
    return this.move(dt) || boxed;
  };

  private move(dt: number): boolean {
    this.next -= dt;
    let moving = false;
    for (let i = 0; i < this.most; i++) {
      const there = i < this.wanted;
      const at = this.come[i]!;
      if (there ? at >= 1 : at <= 0) continue;
      moving = true;
      // The next one leaves the hands only once the last has gone.
      if (there && at === 0) {
        if (this.next > 0) continue;
        this.next = this.pace;
      }
      this.come[i] = Math.min(1, Math.max(0, at + (there ? dt : -dt * 2) / FALL));
    }
    if (moving) this.lay();
    return moving;
  }

  private lay() {
    const [matrix, turn, size] = [new Matrix4(), new Quaternion(), new Vector3()];
    let layers = 0;
    this.come.forEach((come, i) => {
      const { x, y, z, turn: angle } = placeOf(i);
      const up = (1 - come) ** 2 * FROM;
      size.setScalar(come === 0 ? 0 : Math.min(1, 0.7 + come));
      matrix.compose(
        new Vector3(x, this.ground + y + up, this.behind + z),
        turn.setFromAxisAngle(UP, angle),
        size,
      );
      this.mesh.setMatrixAt(i, matrix);
      layers += come;
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    const dark = Math.min(0.55, layers * 0.2);
    this.shadows[1].place(0, this.ground + 0.01, this.behind, FOOTPRINT.x, FOOTPRINT.z, dark, 2);
  }

  dispose() {
    this.group.remove(this.box.group);
    this.mesh.geometry.dispose();
    for (const material of new Set(this.mesh.material as MeshStandardMaterial[])) {
      material.map?.dispose();
      material.dispose();
    }
    this.mesh.dispose();
    for (const shadow of this.shadows) shadow.dispose();
  }
}
