import type { BoxArt, BoxPattern, Company, PhoneDesign } from '../../../design/types';
import { type Artwork, drawFace, type Picture } from '../../../three/box/artwork';
import { mix, readable } from '../../../three/box/colour';
import { grainTile, TILE_CM } from '../../../three/box/paperGrain';
import { Sheet } from '../../../three/box/sheet';
import { boxSize } from '../../../three/box/size';
import { paperLook } from '../../../three/box/stock';
import { photographCanvas } from '../../../three/photo';
import { fit } from '../../../three/studio';
import { printedOn } from './paper';

/** The phone's own pictures, for boxes that show it. */
export interface Portraits {
  front: Picture | null;
  back: Picture | null;
}

/** Stands in until there is a company. */
export const NOBODY: Company = {
  founder: '',
  name: 'Your company',
  logo: 'monogram',
  colour: '#17181a',
};

/** Everything a picture shows besides the box, as a key. */
export function phoneKey(d: PhoneDesign, company: Company | null): string {
  const { box: _box, updatedAt: _at, backdrop: _set, tagline: _line, ...phone } = d;
  return JSON.stringify([phone, company]);
}

let last: { key: string; taken: Promise<Portraits> } | null = null;

/** Front and back of the phone, square on and small. Kept until another phone is asked for. */
export function portraits(d: PhoneDesign, company: Company | null): Promise<Portraits> {
  const key = phoneKey(d, company);
  if (last?.key !== key) {
    last = { key, taken: takePortraits(d, company) };
    last.taken.catch(() => (last = null));
  }
  return last.taken;
}

async function takePortraits(d: PhoneDesign, company: Company | null): Promise<Portraits> {
  const [w, h] = [(d.body.width / 10) * 1.04, (d.body.height / 10) * 1.02];
  const aspect = w / h;
  const height = 420;
  const take = async (yaw: number): Promise<Picture> => {
    const view = { yaw, pitch: 0, distance: fit(0, h), x: 0, y: 0, aspect };
    const width = Math.round(height * aspect);
    return { image: await photographCanvas(d, company, { width, height, view }), aspect };
  };
  return { front: await take(0), back: await take(Math.PI) };
}

/**
 * A flat print of the front of the box, as the printer would send it for approval.
 * It is painted by the same code that prints the 3D box, on the same paper.
 */
export function proof(
  d: PhoneDesign,
  company: Company | null,
  pictures: Portraits,
  over: { art?: BoxArt; pattern?: BoxPattern },
  longest = 300,
): string {
  const { box } = d;
  const { w, h } = boxSize(d);
  const sheet = new Sheet();
  sheet.resize(w, h, longest);
  const paper = printedOn(box.colour, box.stock);
  const ink = readable(printedOn(box.accent, box.stock), paper, 1.35);
  sheet.fill(paper);
  const { specks } = grainTile(paperLook(box.stock).grain);
  if (specks) sheet.tile(specks, TILE_CM);
  const art: Artwork = {
    art: over.art ?? box.art,
    pattern: over.pattern ?? box.pattern,
    name: d.name,
    company: company ?? NOBODY,
    ...pictures,
    frame: { x: 0, y: 0, w, h },
  };
  // Patterns behind a picture are faint. In a small print they are shown a little stronger.
  const soft = mix(paper, ink, box.print === 'foil' ? 0.75 : 0.26);
  drawFace(sheet, art, { ink, soft, shape: null, clear: box.print === 'foil' ? paper : null });
  return sheet.canvas.toDataURL('image/webp', 0.9);
}
