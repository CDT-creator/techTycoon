import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  type ColorRepresentation,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  NoColorSpace,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Material } from '../design/catalog/types';
import type { Finish, Hex } from '../design/types';
import { grain, type GrainName } from './grain';
import { outline } from './solid';

/** Broad families a catalogue material can belong to. */
export type Look =
  'plastic' | 'metal' | 'glass' | 'ceramic' | 'leather' | 'wood' | 'carbon' | 'fabric' | 'rubber';

const METAL_ROUGH: Record<Finish, number> = {
  matte: 0.46,
  satin: 0.3,
  brushed: 0.32,
  gloss: 0.15,
  polished: 0.05,
};
const ROUGH: Record<Finish, number> = {
  matte: 0.62,
  satin: 0.4,
  brushed: 0.45,
  gloss: 0.14,
  polished: 0.06,
};
/** A clear layer on top: how much of it there is, and how rough it is. */
const COAT: Record<Finish, [amount: number, rough: number]> = {
  matte: [0.35, 0.42],
  satin: [0.7, 0.2],
  brushed: [0.7, 0.2],
  gloss: [1, 0.02],
  polished: [1, 0],
};

function coated(finish: Finish, rough: number): MeshPhysicalMaterialParameters {
  const [clearcoat, clearcoatRoughness] = COAT[finish];
  // The layer under the coat is dulled, or every reflection would show twice.
  return { roughness: rough, clearcoat, clearcoatRoughness, specularIntensity: 0.4 };
}

const looks: Record<Look, (finish: Finish) => MeshPhysicalMaterialParameters> = {
  plastic: (f) => ({ roughness: ROUGH[f] }),
  metal: (f) => ({
    metalness: 1,
    roughness: METAL_ROUGH[f],
    anisotropy: f === 'brushed' ? 0.75 : 0,
  }),
  glass: (f) => coated(f, 0.5),
  ceramic: (f) => (f === 'matte' ? { roughness: 0.44 } : coated(f, 0.3)),
  leather: (f) => ({ roughness: f === 'matte' ? 0.66 : 0.48 }),
  wood: (f) =>
    f === 'gloss' || f === 'polished' ? coated(f, 0.5) : { roughness: f === 'matte' ? 0.7 : 0.48 },
  carbon: (f) => (f === 'matte' ? { roughness: 0.46 } : coated(f, 0.36)),
  fabric: () => ({ roughness: 0.92, sheen: 0.9, sheenRoughness: 0.45 }),
  rubber: () => ({ roughness: 0.78, sheen: 0.22, sheenRoughness: 0.4 }),
};

/**
 * The camera's tone curve takes a little off every colour, to make room for the
 * white shine on paint and plastic. Metal has no white shine, so it is given back.
 */
function metalColour(colour: Hex): Color {
  const c = new Color(colour);
  const least = Math.min(...c);
  const lift = least > 0.04 ? 0.04 : Math.sqrt(least * 0.16) - least;
  return c.setRGB(c.r + lift, c.g + lift, c.b + lift);
}

/** A material for a simple part, with no fine detail. Yours to change and dispose. */
export function surface(look: Look, finish: Finish, colour: Hex): MeshPhysicalMaterial {
  const params = looks[look](finish);
  const color = look === 'metal' ? metalColour(colour) : new Color(colour);
  // Cloth and rubber catch light in their own colour.
  if (params.sheen) params.sheenColor = color.clone().lerp(new Color(1, 1, 1), 0.35);
  return new MeshPhysicalMaterial({ ...params, color });
}

/**
 * The glass over a screen, and the border round it. Treated against glare: it mirrors half as much
 * as other glass, and far less from the side, where plain glass would turn into a grey plate.
 */
export const coverGlass = (color: ColorRepresentation) =>
  new MeshPhysicalMaterial({ color, roughness: 0.02, ior: 1.75, specularIntensity: 0.3 });

/** A drawing as a texture. `picture` is false for drawings that hold data, not colours. */
export function canvasTexture(canvas: HTMLCanvasElement, picture = true): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = picture ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Which tile a material uses, how deep it looks and how much it darkens. */
interface Detail {
  grain: GrainName;
  depth: number;
  tone: number;
  extra?: MeshPhysicalMaterialParameters;
}

/** Materials whose detail does not follow from their look and finish. */
const details: Record<string, Detail> = {
  plasticRibbed: { grain: 'dimples', depth: 1, tone: 1 },
  recycledPlastic: { grain: 'flecks', depth: 0.6, tone: 1 },
  plantPlastic: { grain: 'flecks', depth: 0.6, tone: 0.4 },
  reinforcedNylon: { grain: 'fibres', depth: 1, tone: 1 },
  glassTextured: { grain: 'flutes', depth: 1, tone: 1 },
  slate: { grain: 'slate', depth: 1, tone: 1 },
  leather: { grain: 'leather', depth: 1, tone: 1 },
  leatherVegan: { grain: 'hide', depth: 1, tone: 1 },
  leatherCactus: { grain: 'leather', depth: 0.7, tone: 0.7 },
  suede: { grain: 'suede', depth: 1, tone: 1, extra: { sheen: 0.8, sheenRoughness: 0.35 } },
  walnut: { grain: 'walnut', depth: 1, tone: 1 },
  birch: { grain: 'birch', depth: 1, tone: 1 },
  bamboo: { grain: 'bamboo', depth: 1, tone: 1 },
  cork: { grain: 'cork', depth: 1, tone: 1 },
  aramid: { grain: 'twill', depth: 0.7, tone: 0.6 },
  carbon: { grain: 'twill', depth: 1, tone: 1 },
  carbonFrame: { grain: 'twill', depth: 1, tone: 1 },
  carbonForged: { grain: 'forged', depth: 1, tone: 1 },
  linenResin: { grain: 'linen', depth: 0.8, tone: 1, extra: { sheen: 0, roughness: 0.5 } },
  fabric: { grain: 'weave', depth: 1, tone: 1 },
  denim: { grain: 'denim', depth: 1, tone: 1 },
  wool: { grain: 'felt', depth: 1, tone: 1 },
};

/** Titanium keeps faint tool marks even when it is not brushed on purpose. */
const TITANIUM = /^titanium/;

function detailFor(material: Material, finish: Finish): Detail | null {
  const own = details[material.id];
  if (own) return own;
  if (finish === 'gloss' || finish === 'polished') return null;
  if (material.look === 'metal') {
    if (finish === 'brushed') return { grain: 'brushed', depth: 1, tone: 0.8 };
    if (TITANIUM.test(material.id))
      return { grain: 'brushed', depth: 0.35, tone: 0.35, extra: { anisotropy: 0.35 } };
  }
  return { grain: 'blast', depth: finish === 'matte' ? 0.9 : 0.4, tone: 0 };
}

/**
 * The full material for a catalogue entry, with its grain, weave or brushing.
 * The part needs a second set of UVs from `grainFlat` or `grainRound`.
 * Tiles are shared; the material itself is yours to change and dispose.
 * `userData.gain` says how much the colour was lifted to make up for dark grain.
 */
export function materialFor(material: Material, finish: Finish, colour: Hex): MeshPhysicalMaterial {
  const m = surface(material.look, finish, colour);
  m.userData.gain = 1;
  const detail = detailFor(material, finish);
  if (material.id === 'glassShifting')
    m.setValues({ iridescence: 1, iridescenceIOR: 1.8, metalness: 0.55, roughness: 0.3 });
  if (!detail) return m;
  if (detail.extra) m.setValues(detail.extra);
  const tile = grain(detail.grain);
  m.normalMap = tile.normal;
  m.normalScale.setScalar(detail.depth);
  if (m.clearcoat && detail.grain === 'flutes') m.clearcoatNormalMap = tile.normal;
  m.roughnessMap = tile.shade;
  m.roughness = Math.min(1, m.roughness / tile.meanRough);
  if (detail.tone > 0) {
    m.aoMap = tile.shade;
    m.aoMapIntensity = detail.tone;
    brighten(m, 1 / (1 - detail.tone * (1 - tile.meanShade)));
  }
  return m;
}

/** Makes up for the darker parts of a tile, without pushing any channel past full. */
function brighten(m: MeshPhysicalMaterial, gain: number) {
  m.userData.gain = gain;
  m.color.multiplyScalar(1 / Math.max(...m.color, 1 / gain));
}

/**
 * Leans the shading outwards a little towards the edges, as if the part were
 * very slightly domed. A dead flat face reflects one spot of the room and looks
 * like paper; this lets a window slide across it as the product turns.
 * `lean` is how far the shading tips for each millimetre from the middle.
 */
export function dome(g: BufferGeometry, lean = 0.0018): BufferGeometry {
  const at = g.getAttribute('position');
  const facing = g.getAttribute('normal');
  const n = new Vector3();
  for (let i = 0; i < at.count; i++) {
    n.fromBufferAttribute(facing, i);
    n.x += at.getX(i) * lean;
    n.y += at.getY(i) * lean;
    n.normalize();
    facing.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

/** Lays detail flat over a face, with the grain running up the part. */
export function grainFlat(g: BufferGeometry): BufferGeometry {
  const at = g.getAttribute('position');
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) {
    uv[i * 2] = at.getX(i);
    uv[i * 2 + 1] = at.getY(i);
  }
  return g.setAttribute('uv1', new Float32BufferAttribute(uv, 2));
}

/**
 * Wraps detail around the sides of a shape made by `solid` without caps, with
 * the grain running along the edge like a polishing belt.
 */
export function grainRound(
  g: BufferGeometry,
  width: number,
  height: number,
  radius: number,
): BufferGeometry {
  const ring = outline(width, height, radius);
  const count = ring.length;
  const step = (k: number) => {
    const a = ring[k]!;
    const b = ring[(k + 1) % count]!;
    return Math.hypot(b.x - a.x, b.y - a.y);
  };
  const along = [0];
  for (let k = 0; k < count; k++) along.push(along[k]! + step(k));

  const at = g.getAttribute('position');
  const facing = g.getAttribute('normal');
  const flat = g.getAttribute('uv');
  const columns = { position: [...at.array], normal: [...facing.array], uv: [...flat.array] };
  const uv: number[] = [];
  let across = 0;
  for (let i = 0; i < at.count; i++) {
    const k = i % count;
    if (k === 0 && i > 0)
      across += Math.hypot(at.getX(i) - at.getX(i - count), at.getZ(i) - at.getZ(i - count));
    uv.push(across, along[k]!);
  }

  // The last stretch joins up with the first point, so that point is needed twice:
  // once at the start of the tile and once at the end.
  const index = [...g.getIndex()!.array];
  const twins = new Map<number, number>();
  const twin = (i: number) => {
    let t = twins.get(i);
    if (t === undefined) {
      t = uv.length / 2;
      twins.set(i, t);
      columns.position.push(at.getX(i), at.getY(i), at.getZ(i));
      columns.normal.push(facing.getX(i), facing.getY(i), facing.getZ(i));
      columns.uv.push(flat.getX(i), flat.getY(i));
      uv.push(uv[i * 2]!, along[count]!);
    }
    return t;
  };
  for (let t = 0; t < index.length; t += 3) {
    const corners = [index[t]!, index[t + 1]!, index[t + 2]!];
    if (!corners.some((i) => i % count === count - 1)) continue;
    corners.forEach((i, n) => {
      if (i % count === 0) index[t + n] = twin(i);
    });
  }
  g.setAttribute('position', new Float32BufferAttribute(columns.position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(columns.normal, 3));
  g.setAttribute('uv', new Float32BufferAttribute(columns.uv, 2));
  g.setAttribute('uv1', new Float32BufferAttribute(uv, 2));
  return g.setIndex(index);
}
