import { Group, Mesh, type Object3D, Texture } from 'three';
import type { PhoneDesign } from '../../design/types';
import { solid } from '../solid';
import { surface } from '../surface';
import { cameraGroup } from './camera';
import { screenGeometry, screenMaterial, screenTexture } from './screen';
import { bodyShape } from './shape';

/** Frees every geometry, material and texture under an object. */
export function dispose(root: Object3D) {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const v of Object.values(m)) if (v instanceof Texture) v.dispose();
      m.dispose();
    }
  });
}

/** The 3D phone for a design. One unit is a centimetre. */
export class PhoneModel {
  readonly group = new Group();

  constructor(design: PhoneDesign) {
    this.group.scale.setScalar(0.1);
    this.update(design);
  }

  update(design: PhoneDesign) {
    dispose(this.group);
    this.group.clear();
    const shape = bodyShape(design);
    const size = { width: shape.width, height: shape.height, radius: shape.radius };
    const frame = new Mesh(
      solid({ ...size, profile: shape.frame }),
      surface('metal', design.frame.finish, design.frame.colour),
    );
    const back = new Mesh(
      solid({ ...size, profile: shape.back, capBack: true }),
      surface('glass', design.back.finish, design.back.colour),
    );
    const glass = new Mesh(
      solid({ ...size, profile: shape.glass, capFront: true }),
      surface('glass', 'gloss', design.front.colour),
    );
    const screen = new Mesh(
      screenGeometry(design, shape),
      screenMaterial(screenTexture(design)),
    );
    const rear = new Group();
    rear.rotation.y = Math.PI;
    rear.add(cameraGroup(design, shape));
    this.group.add(frame, back, glass, screen, rear);
  }

  dispose() {
    dispose(this.group);
  }
}
