import { CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2 } from 'three';
import type { PhoneDesign } from '../../design/types';
import { slab } from '../solid';
import { surface } from '../surface';
import type { BodyShape } from './shape';

/** One lens, facing +Z, sitting on z = 0. */
export function lens(radius: number, ring: PhoneDesign['camera']['ring']): Group {
  const g = new Group();
  const metal = surface('metal', 'polished', ring);
  const profile = [
    [radius * 0.8, 0],
    [radius, 0],
    [radius, 1.05],
    [radius * 0.97, 1.2],
    [radius * 0.88, 1.2],
    [radius * 0.84, 1.05],
    [radius * 0.84, 0.5],
  ].map(([x, y]) => new Vector2(x, y));
  const rim = new Mesh(new LatheGeometry(profile, 48), metal);
  rim.rotation.x = Math.PI / 2;
  const well = new Mesh(
    new CylinderGeometry(radius * 0.84, radius * 0.84, 0.1, 40),
    new MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.35 }),
  );
  well.rotation.x = Math.PI / 2;
  well.position.z = 0.55;
  const iris = new Mesh(
    new CylinderGeometry(radius * 0.4, radius * 0.4, 0.1, 40),
    new MeshPhysicalMaterial({
      color: 0x10142c,
      roughness: 0.05,
      clearcoat: 1,
      iridescence: 1,
      iridescenceIOR: 1.9,
    }),
  );
  iris.rotation.x = Math.PI / 2;
  iris.position.z = 0.64;
  const cover = new Mesh(
    new CylinderGeometry(radius * 0.85, radius * 0.85, 0.08, 40),
    new MeshPhysicalMaterial({
      color: 0x222a44,
      roughness: 0.02,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0,
    }),
  );
  cover.rotation.x = Math.PI / 2;
  cover.position.z = 1.06;
  g.add(rim, well, iris, cover);
  return g;
}

/** Everything on the back, as seen from behind (+Z out, +X right). */
export function cameraGroup(design: PhoneDesign, shape: BodyShape): Group {
  const g = new Group();
  const { lenses, scale, bump, colour, ring } = design.camera;
  const r = 6.6 * scale;
  const pitch = r * 2 + 3.4;
  const w = r * 2 + 5.4;
  const h = w + (lenses.length - 1) * pitch;
  const x = -shape.width / 2 + w / 2 + 5;
  const y = shape.height / 2 - h / 2 - 5;
  const housing = new Mesh(slab(w, h, bump * 2, w / 2, 0.7, 2), surface('glass', 'gloss', colour));
  housing.position.set(x, y, shape.half);
  g.add(housing);
  lenses.forEach((_, i) => {
    const l = lens(r, ring);
    l.position.set(x, y + h / 2 - w / 2 - i * pitch, shape.half + bump);
    g.add(l);
  });
  return g;
}
