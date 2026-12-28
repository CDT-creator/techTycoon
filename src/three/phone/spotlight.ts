import { Box3, type Group, type Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import { aim, type View } from '../view';
import { ember, type Place, remark, ring, warmth } from './marks';

/** One part of the inside that a page of the lab, or a question on the way to the shops, is about. */
export type Spot = 'chip' | 'memory' | 'cooling' | 'radio' | 'battery';
const SPOTS: readonly string[] = ['chip', 'memory', 'cooling', 'radio', 'battery'] satisfies Spot[];
/** Those that lie on the board. The others are layers of their own. */
type OnBoard = Exclude<Spot, 'cooling' | 'battery'>;
const isLayer = (spot: Spot): spot is 'cooling' | 'battery' =>
  spot === 'cooling' || spot === 'battery';
export const isSpot = (focus: string): focus is Spot => SPOTS.includes(focus);

/** Chips of one kind. On a crowded board they lie on the `far` side, the one facing the screen. */
export interface Chips {
  far: boolean;
  places: Place[];
}
export interface Lit {
  /** The layers of the inside by name. */
  layers: Record<string, Mesh>;
  material: MeshStandardMaterial;
  chips: Record<OnBoard, Chips>;
  /** Depth of the middle of the board, about which it is turned over. */
  pivot: number;
  /** How far the board has moved out, in mm. Below 0, towards the back. */
  away: number;
}

/** What each spot is about. Everything else is dimmed, or taken out of the way. */
const ABOUT: Record<Spot, string[]> = {
  chip: ['board'],
  memory: ['board'],
  radio: ['board'],
  cooling: ['cooling', 'fan'],
  battery: ['battery'],
};
const IN_FRONT = ['cover', 'lids', 'screws', 'cameras', 'fan', 'battery', 'boxes'];
const DIM = 0.32;
/** How clearly the board still shows over the cooling it covers. */
const GHOST = 0.16;
/** Marks float this far above a part, in mm. */
const ABOVE = 0.1;

const variants = new WeakMap<
  MeshStandardMaterial,
  { dim: MeshStandardMaterial; ghost: MeshStandardMaterial }
>();
function variantsOf(material: MeshStandardMaterial) {
  let v = variants.get(material);
  if (!v) {
    const [dim, ghost] = [material.clone(), material.clone()];
    dim.color.setScalar(DIM);
    ghost.setValues({ transparent: true, opacity: GHOST, depthWrite: false });
    variants.set(material, (v = { dim, ghost }));
  }
  return v;
}

/** Whether the board has to be turned over to see what a spot is about. */
export const isBehind = ({ chips }: Lit, spot: Spot | null) =>
  !!spot && !isLayer(spot) && chips[spot].far;

/**
 * Turns a light on one part of the inside: what lies in front of it goes, the rest is
 * dimmed, and the part gets a ring, or for the chip its own warmth. Null puts all back.
 */
export function light(lit: Lit, marks: Group, spot: Spot | null, skin: number) {
  const { layers, material, chips } = lit;
  for (const [name, mesh] of Object.entries(layers)) {
    const about = !spot || ABOUT[spot].includes(name);
    mesh.visible = about || !IN_FRONT.includes(name);
    const { dim, ghost } = variantsOf(material);
    mesh.material = about ? material : spot === 'cooling' && name === 'board' ? ghost : dim;
  }
  marks.removeFromParent();
  remark(marks, []);
  if (!spot) return;
  // On the part itself, so that they move with it while the phone comes apart.
  (layers[isLayer(spot) ? spot : 'board'] ?? layers.midframe)?.add(marks);
  if (spot === 'cooling') {
    const at = raised(chips.chip);
    // Copper and graphite carry the warmth away from the chip. Without them it stays there.
    const wide = layers.cooling ? at.map((p) => ember(p, skin, 2.6, 0.5)) : [];
    remark(marks, [...wide, ...at.map((p) => ember(p, skin, 1, layers.cooling ? 0.8 : 1))]);
    return;
  }
  if (spot === 'battery') return remark(marks, [ring(faceOf(layers.battery!))]);
  const at = raised(chips[spot]);
  const warm = spot === 'chip' ? warmth(skin) : undefined;
  remark(marks, [...(warm ? at.map((p) => ember(p, skin)) : []), ...at.map((p) => ring(p, warm))]);
}

/** The side of a layer that faces the back. */
function faceOf(mesh: Mesh): Place {
  const { min, max } = extent(mesh);
  const [w, h] = [max.x - min.x, max.y - min.y];
  return { x: min.x + w / 2, y: min.y + h / 2, z: min.z - ABOVE, w, h };
}

/** Just above the face that is looked at, which is towards the back unless the board is turned. */
const raised = ({ far, places }: Chips): Place[] =>
  places.map((p) => ({ ...p, z: p.z + (far ? ABOVE : -ABOVE) }));

const MM = 0.1;
/** Clear space above and below the parts, in mm, so that it can be told where they are. */
const ROOM = 38;
/** Room at both sides of the phone together, in mm. */
const SPARE = 11;

/** Where to stand to look at a spot. `side` is 1 where the camera of the phone is on the right. */
export function viewOfSpot({ layers, chips, away }: Lit, spot: Spot, side: number): View {
  const plate = extent(layers.midframe!);
  const wide = plate.max.x - plate.min.x;
  const top = plate.max.y;
  // Of a phone without any cooling, the part around the chip will do.
  const cooler = layers.cooling && extent(layers.cooling);
  const [low, high] =
    spot === 'battery'
      ? heights([faceOf(layers.battery!)])
      : spot !== 'cooling'
        ? heights(chips[spot].places)
        : cooler
          ? [cooler.min.y, cooler.max.y]
          : [top - wide, top];
  const turn = spot === 'cooling' ? 0.32 : 0.42;
  return aim(
    new Vector3(
      0,
      // Most of these parts lie near the top. No higher than this, or half the stage is empty.
      Math.min((low + high) / 2, top - wide * 0.66) * MM,
      // Between the board and the frame, which are both to be seen. Over the cooling it lies down.
      away * (spot === 'cooling' ? 0.24 : 0.72) * MM,
    ),
    Math.PI + side * turn,
    0.26,
    // Always from one side of the phone to the other. What is wider than the stage would lie
    // under the figures and the view keys.
    (wide * Math.cos(turn) + SPARE) * MM,
    (high - low + ROOM) * MM,
  );
}

const heights = (places: Place[]) =>
  [
    Math.min(...places.map((p) => p.y - p.h / 2)),
    Math.max(...places.map((p) => p.y + p.h / 2)),
  ] as const;

function extent({ geometry }: Mesh): Box3 {
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
}
