import { type BufferGeometry, Group, Mesh, PlaneGeometry, Vector3 } from 'three';
import type { Material } from '../../../design/catalog/types';
import type { Finish, Hex } from '../../../design/types';
import { slab, solid } from '../../../three/solid';
import { aim } from '../../../three/studio';
import { dome, grainFlat, grainRound, materialFor, surface } from '../../../three/surface';
import type { Shot } from './samples';

/** Of every photograph of a material, in pixels. Three for each one on the smallest tile. */
const SIZE = { width: 300, height: 225 };

/**
 * A sheet pressed into one soft ridge, the way makers of car paint show their colours:
 * light runs along the curve and tells gloss from satin and cloth from steel at a glance.
 */
function pressed(): BufferGeometry {
  const [size, cells] = [90, 96];
  const g = new PlaneGeometry(size, size, cells, cells);
  const at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i), at.getY(i)];
    const along = y * 0.8 - x * 0.6;
    const across = (x * 0.8 + y * 0.6 + along * along * 0.006 + 5) / 13;
    at.setZ(i, 12 * Math.exp(-across * across));
  }
  g.computeVertexNormals();
  return grainFlat(g);
}

/** What a back is made of. */
export function sheetShot(material: Material, finish: Finish, colour: Hex): Shot {
  return {
    ...SIZE,
    build: () => new Mesh(pressed(), materialFor(material, finish, colour)),
    view: aim(new Vector3(0, 0, 0.4), -0.1, 0.12, 4.4, 3.3),
    raking: true,
  };
}

/** A corner of the frame round a dark screen, seen from the side. */
export function rimShot(material: Material, finish: Finish, colour: Hex): Shot {
  const size = { width: 72, height: 80, radius: 14 };
  const profile = [
    { inset: 1.4, z: -4, sharp: true },
    { inset: 0.5, z: -4.4, sharp: true },
    { inset: 0.12, z: -4.2 },
    { inset: 0, z: -3.6 },
    { inset: 0, z: 3.6 },
    { inset: 0.12, z: 4.2 },
    { inset: 0.5, z: 4.4 },
    { inset: 1.2, z: 4.4, sharp: true },
    { inset: 1.6, z: 3.9, sharp: true },
  ];
  return {
    ...SIZE,
    build: () => {
      const rim = grainRound(solid({ ...size, profile }), size.width, size.height, size.radius);
      const glass = slab(size.width - 2.4, size.height - 2.4, 8.6, size.radius - 1.2, 0.4);
      const dark = surface('glass', 'gloss', '#0c0c0e');
      // The screen is only there to show where the edge ends, so it reflects little.
      dark.setValues({ clearcoat: 0.12, specularIntensity: 0.1 });
      return new Group().add(
        new Mesh(rim, materialFor(material, finish, colour)),
        new Mesh(dome(glass), dark),
      );
    },
    view: aim(new Vector3(3.42, 3.28, 0.1), 0.86, 0.5, 2.3, 1.72),
    raking: true,
  };
}
