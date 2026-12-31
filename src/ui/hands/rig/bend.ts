import { type BufferAttribute, Matrix4, Mesh, type Object3D, Vector3 } from 'three';
import { finer } from './finer';
import { ease, type Play, type Stage } from './play';
import { mark, part, block, rod, shadow } from './props';

/** Seconds: what has given way goes on giving, the press waits, and it goes up again. */
const [GOES, STAY, UP] = [0.3, 0.35, 0.9];
/** Kilograms with which the press has come down on it, and seconds between two creaks. */
const TOUCHES = 4;
const CREAKS = 0.45;
/** How far a phone bends that is pressed exactly as hard as it bears, as one part of a circle, per centimetre. */
const GIVES = 0.033;

/** The corners of everything a phone is made of, so that all of it can be bent alike. */
class Bender {
  private meshes: { mesh: Mesh; base: Float32Array; to: Matrix4; from: Matrix4 }[] = [];

  constructor(private root: Object3D) {
    this.take(root);
  }

  /** Bends something along from now on that lies on the phone as if it were still straight. */
  take(object: Object3D) {
    const { root } = this;
    root.updateWorldMatrix(true, true);
    const home = root.matrixWorld.clone().invert();
    object.traverse((o) => {
      if (!(o instanceof Mesh) || !o.geometry.attributes.position) return;
      const to = home.clone().multiply(o.matrixWorld);
      // Its own copy, because the same shape may be used twice and would then be bent twice.
      const old = o.geometry;
      o.geometry = finer(old, to);
      if (!old.userData.shared) old.dispose();
      const at = o.geometry.attributes.position as BufferAttribute;
      const base = new Float32Array(at.count * 3);
      const v = new Vector3();
      for (let i = 0; i < at.count; i++)
        v.fromBufferAttribute(at, i)
          .applyMatrix4(to)
          .toArray(base, i * 3);
      this.meshes.push({ mesh: o, base, to, from: to.clone().invert() });
    });
  }

  /** Bends the phone along its height round a circle with this curve, in millimetres of the model. */
  bend(curve: number) {
    const v = new Vector3();
    for (const { mesh, base, from } of this.meshes) {
      const at = mesh.geometry.attributes.position as BufferAttribute;
      for (let i = 0; i < at.count; i++) {
        v.fromArray(base, i * 3);
        if (Math.abs(curve) > 1e-7) {
          const angle = v.y * curve;
          const r = 1 / curve - v.z;
          v.set(v.x, r * Math.sin(angle), 1 / curve - r * Math.cos(angle));
        }
        v.applyMatrix4(from);
        at.setXYZ(i, v.x, v.y, v.z);
      }
      at.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
    }
    this.root.updateMatrixWorld(true);
  }
}

/** A phone lies on two rails, and a press comes down on its middle. */
export function bendPlay({ design, model, holder, props, leave, beat, look }: Stage): Play {
  const { width, height, thickness } = design.body;
  const [w, h, t2] = [width / 10, height / 10, thickness / 20];
  const reach = h * 0.4;
  for (const side of [-1, 1]) {
    const rail = part(rod(0.55, w * 1.5), 'steel', side * reach, -t2 - 0.55, 0);
    rail.rotation.x = Math.PI / 2;
    props.add(rail, part(block(1.3, 2.6, w * 1.5), 'dark', side * reach, -t2 - 2.2, 0));
  }
  props.add(part(block(h * 1.15, 0.7, w * 1.7), 'dark', 0, -t2 - 3.8, 0));
  const dark = shadow();
  dark.position.y = -t2 - 3.42;
  dark.scale.set(h * 1.1, w * 1.8, 1);
  props.add(dark);
  const nose = part(rod(0.7, w * 1.3), 'rubber');
  nose.rotation.x = Math.PI / 2;
  const arm = part(rod(0.8, 9), 'steel');
  const head = part(block(2.6, 1, w * 1.1), 'dark');
  props.add(nose, arm, head);
  const press = (y: number) => {
    nose.position.y = y + 0.7;
    head.position.y = y + 1.8;
    arm.position.y = y + 6.6;
  };
  // Its screen looks up, and its long side runs across the picture.
  holder.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'XYZ');
  /** Taking a phone to pieces for it is slow, so that waits until somebody presses. */
  let made: Bender | null = null;
  const bender = () => (made ??= new Bender(model.group));
  let broke = false;
  const curveOf = (strain: number) => (GIVES * strain) / 10;
  const sag = (curve: number) => (1 - Math.cos(reach * 10 * curve)) / Math.max(curve, 1e-9) / 10;
  const put = (curve: number, touching: boolean) => {
    // The rails hold its ends, so it is the middle that goes down.
    bender().bend(curve);
    const low = curve ? sag(curve) : 0;
    holder.position.y = -low;
    if (touching) press(t2 - low);
  };

  let creaked = 0;
  const view = { yaw: 0.24, pitch: 0.13, distance: h * 3.1, x: 0, y: -0.4, aspect: 1.35 };

  return {
    view,
    rest() {
      if (made) put(0, false);
      press(t2 + 2.6);
      creaked = 0;
    },
    follow(setting, { strain }, dt) {
      if (setting.test !== 'bend') return;
      const near = Math.min(1, setting.kilograms / TOUCHES);
      if (near < 1) {
        if (made) put(0, false);
        return press(t2 + 2.6 * (1 - near));
      }
      put(curveOf(Math.min(1, strain)), true);
      creaked -= dt;
      if (strain > 0.6 && creaked <= 0) {
        creaked = CREAKS;
        beat('creak');
      }
    },
    end(t, _dt, _setting, result) {
      const worst = Math.min(2.2, result.strain);
      if (!broke && !result.held) {
        broke = true;
        beat(result.place === 'glass' ? 'crack' : 'snap');
        const kind = result.place === 'glass' ? 'cracks' : 'marks';
        const it = mark(design, 'front', kind, { x: width * 0.12, y: 0, strain: worst });
        const phone = bender();
        leave(it);
        phone.take(it);
      }
      const gives = result.held ? 0 : GOES;
      const now = gives ? 1 + (worst - 1) * ease(t, 0, gives) : worst;
      if (t < gives + STAY) {
        put(curveOf(now), true);
        return false;
      }
      // The bow and the cracks are to be seen from above.
      if (!result.held) look({ ...view, pitch: 0.72, distance: h * 2.9 });
      // What was not too much springs back. The rest stays as a bow.
      const up = ease(t - gives - STAY, 0, UP);
      const stays = result.held ? 0 : Math.min(0.7, 0.3 + (worst - 1) * 0.5) * worst;
      put(curveOf(worst + (stays - worst) * up), false);
      press(t2 - sag(curveOf(worst)) + up * 3.4);
      return t > gives + STAY + UP + 0.4;
    },
  };
}
