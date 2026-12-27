import { memo } from 'react';
import type { Lens } from '../../../design/catalog/types';
import { block, oval, type Pen, shape, upright } from './brushes';
import { paintDaisy, paintPollen } from './closeUps';
import { paintHarbour } from './harbour';
import { blank, dice, Painted } from './painted';

/** Near is warm and far is cool, as in the maps a depth sensor makes. */
function heatOf(distance: number): string {
  const stops = [
    [255, 226, 110],
    [250, 140, 60],
    [214, 58, 92],
    [122, 40, 140],
    [40, 30, 100],
  ];
  const at = Math.min(0.9999, Math.max(0, distance)) * (stops.length - 1);
  const [a, b] = [stops[Math.floor(at)]!, stops[Math.floor(at) + 1]!];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * (at % 1))).join()})`;
}

/** Width of the picture in scene units, and its middle. Long lenses find the lighthouse. */
export function framing(zoom: number): { width: number; x: number; y: number } {
  const reach = Math.min(1, Math.max(0, Math.log10(zoom)) / 0.65);
  return { width: 100 / zoom, x: 14.6 * Math.min(1, reach * 1.6), y: -17.1 * reach };
}

/** How good a lens looks, 0 to 1. Quality grows by multiplying over the years, and eyes count doublings. */
export const levelOf = (quality: number) =>
  Math.min(1, Math.max(0, Math.log(quality / 0.25) / Math.log(100 / 0.25)));

/** Pixels across a picture that hold real detail, out of 350: some from the count, more from the glass. */
export const detailOf = (quality: number, megapixels: number) =>
  Math.round(
    40 + 310 * (0.6 * levelOf(quality) ** 1.6 + 0.4 * Math.min(1, (megapixels / 24) ** 0.5)),
  );

/** What a sensor does to a scene: too few pixels, burnt skies, weak colour and grain. */
export function develop(c: Pen, quality: number, night: boolean, grey: boolean) {
  const { width: w, height: h } = c.canvas;
  const picture = c.getImageData(0, 0, w, h);
  const { data } = picture;
  // The dark asks more of a sensor than the day does.
  const poor = night ? 1 - levelOf(quality) ** 2 : 1 - levelOf(quality);
  const roll = dice(97);
  const grain = night ? 3 + 58 * poor ** 1.6 : 1 + 17 * poor ** 2;
  const colour = grey ? 0 : night ? 1 - poor * 0.55 : 1.05 - poor * 0.45;
  const gain = night ? 1.5 - poor * 0.95 : 1.02 + poor * 0.12;
  const lift = poor * 10;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    const l = r * 0.3 + g * 0.59 + b * 0.11;
    const speck = (roll() + roll() - 1) * grain;
    for (let k = 0; k < 3; k++) {
      const v = l + (data[i + k]! - l) * colour;
      // Colour grain is what makes a cheap sensor look cheap.
      const own = grey ? 0 : (roll() - 0.5) * grain * 0.9;
      data[i + k] = (grey ? (v - 128) * 1.22 + 122 : v) * gain + lift + speck + own;
    }
  }
  c.putImageData(picture, 0, 0);
}

/** Dusk falls: everything goes blue and the lamps come on. */
function nightfall(c: Pen, zoom: number) {
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = upright(c, -60, 60, [0, '#1a2450'], [0.55, '#3b4a7c'], [1, '#232c50']);
  c.fillRect(-120, -90, 240, 180);
  c.globalCompositeOperation = 'lighter';
  const lamp = (x: number, y: number, r: number, colour: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const [dx, dy] of [
    [-104, -8],
    [106, 12],
  ] as const) {
    const g = c.createLinearGradient(14.5, -18, 14.5 + dx, -18 + dy);
    g.addColorStop(0, `rgba(255,232,170,${zoom > 2 ? 0.4 : 0.7})`);
    g.addColorStop(1, 'rgba(255,232,170,0)');
    shape(c, '#000', 14.5, -18.3, 14.5 + dx, -18 + dy - 9, 14.5 + dx, -18 + dy + 9, 14.5, -17.4);
    c.fillStyle = g;
    c.fill();
  }
  // A long lens exposes for the lamp, so the glare shrinks as it gets closer.
  lamp(14.5, -17.9, 11 / Math.sqrt(zoom), `rgba(255,226,150,${zoom > 2 ? 0.55 : 0.95})`);
  oval(c, '#ffe9b0', 14.5, -17.9, zoom > 2 ? 0.7 : 1.3, zoom > 2 ? 0.9 : 1.2);
  for (const [x, y] of [
    [23.5, 1.7],
    [27.9, 1.7],
  ] as const) {
    block(c, '#c98a30', x - 0.7, y - 0.7, 1.4, 1.5);
    lamp(x, y, 4, 'rgba(255,180,80,0.6)');
  }
  block(c, '#8a6020', -55.8, 7.1, 4.6, 1.7, 0.2);
  lamp(-53, 8, 9, 'rgba(255,180,90,0.5)');
  block(c, '#a8702c', 64, 19.6, 15, 6.2);
  lamp(71, 23, 22, 'rgba(255,170,90,0.5)');
  const roll = dice(31);
  for (let i = 0; i < 70; i++)
    oval(
      c,
      'rgba(235,240,255,0.8)',
      (roll() - 0.5) * 230,
      -78 + roll() * 62,
      (0.12 + roll() * 0.2) / zoom ** 0.7,
    );
  c.globalCompositeOperation = 'source-over';
}

/** What a photograph needs to know about a lens. */
export type Seen = Pick<Lens, 'id' | 'type' | 'quality' | 'zoom' | 'megapixels'> & {
  /** How many times the middle of the picture has been enlarged instead of using a longer lens. */
  crop?: number;
};

/** The harbour as a lens would take it, by day or by night. */
export function paintPhotograph(c: Pen, w: number, h: number, lens: Seen, night: boolean) {
  const { type, quality, megapixels, crop = 1 } = lens;
  const across =
    type === 'depth'
      ? 16 + quality * 2.4
      : Math.max(12, ((detailOf(quality, megapixels) / crop) * w) / 350);
  const small = blank(across, (across * h) / w);
  const close = type === 'macro';
  const { width, x, y } = framing(close || type === 'depth' ? 1 : lens.zoom * crop);
  const scale = small.canvas.width / width;
  small.translate(small.canvas.width / 2, small.canvas.height / 2);
  small.scale(scale, scale);
  if (close) (quality > 30 ? paintPollen : paintDaisy)(small);
  else {
    small.translate(-x, -y);
    if (type === 'depth') paintHarbour(small, (_, far) => heatOf(far), false);
    else paintHarbour(small, (colour) => colour, true);
  }
  if (night && type !== 'depth') nightfall(small, close ? 1 : lens.zoom * crop);
  small.setTransform(1, 0, 0, 1, 0, 0);
  if (type !== 'depth') develop(small, quality, night, type === 'mono');
  c.imageSmoothingQuality = 'high';
  c.drawImage(small.canvas, 0, 0, w, h);
  if (type === 'depth') {
    // The points it measured.
    c.fillStyle = 'rgba(255,255,255,0.5)';
    const step = w / Math.min(44, across);
    for (let px = step / 2; px < w; px += step)
      for (let py = step / 2; py < h; py += step) c.fillRect(px, py, w / 260, w / 260);
  } else {
    // Cheap glass is darker and softer in the corners, wide glass most of all.
    const fade = c.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.68);
    fade.addColorStop(0, 'rgba(8,8,20,0)');
    fade.addColorStop(
      1,
      `rgba(8,8,20,${(0.06 + (1 - levelOf(quality)) * (type === 'ultrawide' ? 0.6 : 0.4)).toFixed(2)})`,
    );
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
  }
}

/** The picture this lens would take from the same spot. */
export const SamplePicture = memo(function SamplePicture({
  lens,
  night = false,
  width = 104,
}: {
  lens: Seen;
  night?: boolean;
  width?: number;
}) {
  return (
    <Painted
      name={`sample ${lens.id} ${lens.zoom} ${lens.crop} ${night}`}
      width={width}
      height={Math.round(width * 0.75)}
      paint={(c, w, h) => paintPhotograph(c, w, h, lens, night)}
    />
  );
});
