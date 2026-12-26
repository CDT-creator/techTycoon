import {
  BufferAttribute,
  CanvasTexture,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { BoxDesign, Company } from '../../design/types';
import { fontReady } from '../logo';
import { logo } from './artwork';
import type { Carton, StickerSpot } from './carton';
import { mix, readable } from './colour';
import { clamp01, heavy, leave, lerp, settle, span } from './motion';
import { grainTile } from './paperGrain';
import { collar, drum } from './round';
import { Sheet } from './sheet';
import { sleeve } from './shell';
import type { BoxSize } from './size';

/** What keeps the box shut until it is opened. */
export interface Seal {
  /** 0 untouched, 1 undone. */
  pose(t: number): void;
  paint(box: BoxDesign, company: Company): void;
  dispose(): void;
}

export function makeSeal(size: BoxSize, box: BoxDesign, carton: Carton): Seal | null {
  if (box.seal === 'sticker') return sticker(carton);
  if (box.seal === 'band') return band(size, carton);
  if (box.seal === 'wrap') return wrap(size, carton);
  return null;
}

/** A small printed sheet on its own material. */
class Label {
  readonly sheet = new Sheet();
  readonly texture = new CanvasTexture(this.sheet.canvas);
  readonly material = new MeshPhysicalMaterial({ map: this.texture, roughness: 0.5 });
  private shown = '';

  constructor(
    private w: number,
    private h: number,
    private longest: number,
    private draw: (s: Sheet, box: BoxDesign, company: Company) => void,
  ) {
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.material.color.setScalar(0.9);
  }

  paint(box: BoxDesign, company: Company) {
    const key = JSON.stringify([box.colour, box.accent, company, fontReady()]);
    if (key === this.shown) return;
    this.shown = key;
    // The size of a texture is fixed once it has been sent.
    if (this.sheet.resize(this.w, this.h, this.longest)) this.texture.dispose();
    this.draw(this.sheet, box, company);
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
    this.material.dispose();
  }
}

/** The seal's colour: the accent, or a tone of the box when the two are too alike to see. */
const tone = (box: BoxDesign) => readable(box.accent, box.colour, 1.25);

const RADIUS = 1.25;

/** Round stickers across the seams. The upper half peels off and curls back. */
function sticker(carton: Carton): Seal {
  const label = new Label(2.5, 2.5, 256, (s, box, company) => {
    const colour = tone(box);
    const ink = readable('#ffffff', colour, 1.8);
    s.fill(colour);
    s.c.strokeStyle = ink;
    s.c.lineWidth = 0.05;
    s.c.beginPath();
    s.c.arc(1.25, 1.25, 1.08, 0, 7);
    s.c.stroke();
    logo(s, company, ink, 0.72, 0.72, 1.06);
  });
  label.material.side = 2;
  label.material.clearcoat = 0.5;
  label.material.clearcoatRoughness = 0.2;
  const discs = carton.sticker.spots.map((spot) => {
    const disc = new Mesh(new PlaneGeometry(1, 1, 16, 28), label.material);
    disc.frustumCulled = false;
    carton.sticker.holder.add(disc);
    return { disc, spot };
  });
  let at = -1;
  return {
    pose(t) {
      if (t === at) return;
      at = t;
      for (const { disc, spot } of discs) curl(disc.geometry, spot, heavy(t, 2));
    },
    paint: (box, company) => label.paint(box, company),
    dispose: () => label.dispose(),
  };
}

/** Lays a disc over a seam, with the part past `t` rolled up off the surface. */
function curl(g: PlaneGeometry, spot: StickerSpot, t: number) {
  const face = new Vector3(...spot.face);
  const up = new Vector3(...spot.up);
  const right = up.clone().cross(face);
  const at = new Vector3(...spot.at);
  // Past the edge the sticker runs over the next surface.
  const along = spot.over ? face.clone().negate() : up;
  const out = spot.over ? new Vector3(...spot.over) : face;
  const lift = 0.012;
  const ends = spot.ends ?? Infinity;
  const roll = 0.42;
  const from = RADIUS * (1 - t * 0.96);
  const position = g.getAttribute('position') as BufferAttribute;
  const uv = g.getAttribute('uv') as BufferAttribute;
  const { widthSegments: across, heightSegments: down } = g.parameters;
  const p = new Vector3();
  for (let row = 0, i = 0; row <= down; row++) {
    const s = RADIUS * (1 - (2 * row) / down);
    const half = Math.sqrt(Math.max(0, RADIUS * RADIUS - s * s));
    for (let col = 0; col <= across; col++, i++) {
      const l = half * ((2 * col) / across - 1);
      const bend = spot.round ? spot.round * Math.sin(l / spot.round) : l;
      const sink = spot.round ? spot.round * (1 - Math.cos(l / spot.round)) : 0;
      const flat = Math.min(s, from);
      p.copy(at).addScaledVector(right, bend).addScaledVector(face, -sink);
      const rise = lift + (spot.step ?? 0) * span(flat, -0.1, 0.02);
      if (flat < -ends) p.addScaledVector(up, -ends - lift).addScaledVector(face, flat + ends);
      else if (flat < 0) p.addScaledVector(up, flat).addScaledVector(face, rise);
      else p.addScaledVector(along, flat).addScaledVector(out, rise);
      if (s > from) {
        const angle = Math.min((s - from) / roll, Math.PI * 1.25);
        const rest = s - from - angle * roll;
        const [a, b] = flat < 0 ? [up, face] : [along, out];
        p.addScaledVector(a, Math.sin(angle) * roll + Math.cos(angle) * rest);
        p.addScaledVector(b, (1 - Math.cos(angle)) * roll + Math.sin(angle) * rest);
      }
      position.setXYZ(i, p.x, p.y, p.z);
      uv.setXY(i, 0.5 + l / (RADIUS * 2), 0.5 + s / (RADIUS * 2));
    }
  }
  position.needsUpdate = uv.needsUpdate = true;
  g.computeVertexNormals();
}

const BAND = 3.2;

/** A printed paper band below the artwork, which slides off over the top in one piece. */
function band(size: BoxSize, carton: Carton): Seal {
  const { w, h, d } = size;
  const round = size.style === 'tube';
  const wide = round ? (Math.PI * w) / 2 : w;
  const label = new Label(wide, BAND, 768, (s, box, company) => {
    const colour = tone(box);
    const ink = readable(box.colour, colour, 2);
    s.fill(colour);
    s.c.fillStyle = mix(colour, ink, 0.55);
    s.c.fillRect(0, 0.2, wide, 0.045);
    s.c.fillRect(0, BAND - 0.245, wide, 0.045);
    const style = s.fitted(company.name, w * 0.55, { size: 0.8, spacing: -0.02, colour: ink });
    const long = s.measure(company.name, style);
    const mark = 1;
    const left = (wide - long - mark - 0.35) / 2;
    logo(s, company, ink, left, (BAND - mark) / 2, mark);
    s.text(company.name, left + mark + 0.35, BAND / 2 + style.size * 0.35, style);
  });
  label.texture.wrapS = RepeatWrapping;
  label.material.transparent = true;
  const plain = new MeshPhysicalMaterial({ roughness: 0.6, transparent: true });
  const slip = 0.05;
  const loop = round
    ? new Mesh(collar(w / 2 + slip, -BAND / 2, BAND / 2, 0.03), label.material)
    : new Mesh(
        sleeve({ w: w + slip * 2, h: BAND, d: d + slip * 2 + clasp(size), board: 0.03, mouth: 1 }),
        [label.material, plain, plain, plain, plain],
      );
  loop.position.z = clasp(size) / 2;
  carton.group.add(loop);
  return {
    pose(t) {
      const gone = leave(span(t, 0.08, 1));
      loop.position.y = lerp(-h * 0.17, h / 2 + BAND * 1.6, gone);
      const left = 1 - span(t, 0.75, 1);
      label.material.opacity = plain.opacity = left;
      loop.visible = left > 0;
    },
    paint(box, company) {
      label.paint(box, company);
      plain.color.set(tone(box)).multiplyScalar(0.9);
    },
    dispose() {
      label.dispose();
      plain.dispose();
    },
  };
}

/** The string on the slim box stands off its front, so bands and film go round it. */
const clasp = (size: BoxSize) => (size.style === 'slim' ? 0.36 : 0);

/** Film that only shows where it catches the light. */
function clearFilm(): MeshPhysicalMaterial {
  const creased = grainTile('film').normal.clone();
  creased.userData = {};
  creased.repeat.setScalar(0.1 / 14);
  const film = new MeshPhysicalMaterial({
    color: 0x000000,
    roughness: 0.08,
    ior: 1.8,
    normalMap: creased,
    transparent: true,
    depthWrite: false,
  });
  film.normalScale.setScalar(0.6);
  film.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float glint = clamp(max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), 0.0, 1.0);
      gl_FragColor = vec4(outgoingLight / max(glint, 0.001), (0.06 + 0.94 * smoothstep(0.03, 1.0, glint)) * opacity);`,
    );
  };
  return film;
}

/** Clear film with a coloured tear strip that runs round the box before the two halves come away. */
function wrap(size: BoxSize, carton: Carton): Seal {
  const { w, h, d } = size;
  const film = clearFilm();
  const paper = new MeshPhysicalMaterial({ roughness: 0.4, transparent: true });
  const loose = 0.045;
  const extra = clasp(size);
  const half = (end: 1 | -1) => {
    const reach = h / 2 + loose;
    if (size.style === 'tube') {
      const sheet = { bottom: -reach, top: reach };
      return drum({ r: w / 2 + loose, from: end * reach, to: 0, board: 0.01, sheet });
    }
    const g = sleeve({
      w: w + loose * 2,
      h: reach,
      d: d + loose * 2 + extra,
      board: 0.01,
      mouth: end === 1 ? -1 : 1,
      closed: true,
    });
    return g.translate(0, (end * reach) / 2, extra / 2);
  };
  // Only the outside of the film catches light; the hidden inside would double it.
  const outside = (g: ReturnType<typeof half>) => {
    g.groups = g.groups.filter((group) => group.materialIndex !== 2);
    return new Mesh(g, [film, film, film, film, film, film]);
  };
  const top = outside(half(1));
  const bottom = outside(half(-1));
  const strip = new Mesh(
    size.style === 'tube'
      ? collar(w / 2 + loose * 1.6, -0.18, 0.18, 0.01)
      : sleeve({ w: w + loose * 3, h: 0.36, d: d + loose * 3 + extra, board: 0.01, mouth: 1 }),
    paper,
  );
  strip.geometry.clearGroups();
  strip.position.z = extra / 2;
  const count = strip.geometry.getIndex()!.count;
  const all = new Group();
  all.add(top, bottom, strip);
  carton.group.add(all);
  return {
    pose(t) {
      const torn = span(t, 0, 0.45);
      strip.geometry.setDrawRange(0, Math.floor((count * (1 - torn)) / 3) * 3);
      strip.visible = torn < 1;
      const off = span(t, 0.38, 1);
      top.position.y = leave(off) * h * 0.55;
      bottom.position.y = -leave(off) * h * 0.55;
      const crush = 1 + settle(off) * 0.05;
      top.scale.set(crush, 1 - off * 0.25, crush);
      bottom.scale.copy(top.scale);
      film.opacity = clamp01(1.4 - off * 1.4);
      all.visible = off < 1;
    },
    paint: (box) => paper.color.set(tone(box)),
    dispose() {
      film.normalMap?.dispose();
      film.dispose();
      paper.dispose();
    },
  };
}
