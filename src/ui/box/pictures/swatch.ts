import { Color, Group, Mesh, MeshPhysicalMaterial } from 'three';
import type { Hex } from '../../../design/types';
import { Shadow } from '../../../three/box/gloom';
import { grainTile } from '../../../three/box/paperGrain';
import { strip } from '../../../three/box/ribbon';
import { panel } from '../../../three/box/shell';
import { paperLook } from '../../../three/box/stock';
import type { View } from '../../../three/studio';
import { printedOn } from './paper';

/** A sheet that lies flat and then turns up at one end: along, and up. Centimetres. */
const CURL: [number, number][] = [
  [-2.5, 0.02],
  [-1, 0.03],
  [0, 0.08],
  [0.78, 0.36],
  [1.32, 0.9],
  [1.53, 1.38],
];
/** Near enough for the grain to show. */
export const SWATCH_VIEW: View = {
  yaw: 0.44,
  pitch: 0.7,
  distance: 7.8,
  x: 0.3,
  y: 0.3,
  aspect: 1.33,
};

/** A sheet of paper lifting off a piece of the same board, to photograph. */
export class Swatch {
  readonly group = new Group();
  private readonly board = new Mesh(panel(5, 3.5, 0.2, 0.08));
  private readonly sheet = new Mesh(strip(CURL, 3.2, 0, false));
  private readonly shade = new Shadow();
  private made: MeshPhysicalMaterial[] = [];

  constructor() {
    this.group.add(this.board, this.sheet, this.shade.mesh);
    this.shade.place(1.05, 0, 0.012, 1, 3, 0.36, 0.45);
    this.shade.mesh.rotation.set(0, 0, 0);
    // Lies on a table like everything else.
    this.group.rotation.x = -Math.PI / 2;
  }

  dress(stock: string, colour: Hex) {
    this.undress();
    const face = paperMaterial(stock, colour);
    const edge = new MeshPhysicalMaterial({ color: paperLook(stock).core, roughness: 0.9 });
    this.board.material = [face, edge, edge];
    this.sheet.material = face;
    this.made = [face, edge];
  }

  dispose() {
    this.undress();
    this.shade.dispose();
    this.board.geometry.dispose();
    this.sheet.geometry.dispose();
  }

  private undress() {
    for (const m of this.made) m.dispose();
  }
}

/** The box dims its paper by this much, so that white card still has edges. */
const ALBEDO = 0.8;

/** A paper with a colour printed on it, with the grain and shine it has on the 3D box. */
function paperMaterial(stock: string, colour: Hex): MeshPhysicalMaterial {
  const look = paperLook(stock);
  const { normal, flecked } = grainTile(look.grain);
  const ink = new Color(printedOn(colour, stock));
  const m = new MeshPhysicalMaterial({
    map: flecked,
    normalMap: normal,
    color: ink.clone().multiplyScalar(ALBEDO),
    roughness: look.roughness,
    metalness: look.metalness,
    clearcoat: look.clearcoat,
    clearcoatRoughness: look.clearcoatRoughness,
    iridescence: look.iridescence,
    sheen: look.sheen,
    sheenRoughness: 0.4,
    sheenColor: ink.clone().lerp(new Color(1, 1, 1), 0.12),
    specularIntensity: look.roughness > 0.5 ? 0.3 : 0.6,
    side: 2,
  });
  m.normalScale.setScalar(look.relief * 1.5);
  return m;
}
