import { type Material, Mesh, type Object3D, Texture } from 'three';

/**
 * Frees the geometry and textures under an object. Anything marked with
 * `userData.shared` is left alone. Materials are let go without `dispose`,
 * which would throw their compiled shaders away and make the next change stutter.
 */
export function dispose(root: Object3D) {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if (!o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [o.material].flat() as Material[]) {
      if (m.userData.shared) continue;
      for (const v of Object.values(m)) if (v instanceof Texture && !v.userData.shared) v.dispose();
    }
  });
}

/** The parts of a phone, each built again only when what it is made from changes. */
export class Sections {
  private made = new Map<string, { key: string; object: Object3D }>();

  get(name: string): Object3D | undefined {
    return this.made.get(name)?.object;
  }

  make(name: string, parent: Object3D, from: unknown[], build: () => Object3D): Object3D {
    const key = JSON.stringify(from);
    const old = this.made.get(name);
    if (old?.key === key) return old.object;
    this.drop(name);
    const object = build();
    parent.add(object);
    this.made.set(name, { key, object });
    return object;
  }

  drop(name: string) {
    const old = this.made.get(name);
    if (!old) return;
    old.object.removeFromParent();
    dispose(old.object);
    this.made.delete(name);
  }

  dropAll() {
    for (const name of this.made.keys()) this.drop(name);
  }
}
