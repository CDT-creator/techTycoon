import type { Selfie } from '../../../design/catalog/types';
import { paintPhotograph, paintSelfie, type Seen } from '../../design/pictures/parts';

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';

interface Finder {
  year: number;
  /** One of the lenses on the back, with the zoom buttons for all of them. */
  lens?: Seen;
  zooms?: { label: string; on: boolean }[];
  night?: boolean;
  /** Or the camera on the front. */
  selfie?: Selfie;
}

/** The camera app: what the lens sees, a shutter, and a button for every lens. */
export function paintViewfinder(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  { year, lens, zooms = [], night = false, selfie }: Finder,
) {
  const u = w / 100;
  c.fillStyle = '#000';
  c.fillRect(0, 0, w, h);
  // The picture is three by four; a short screen has to cut a little off.
  const tall = Math.min((w * 4) / 3, h * 0.78);
  const top = Math.min((h - tall) * 0.36, 26 * u);
  const photo = document.createElement('canvas');
  photo.width = Math.round(w);
  photo.height = Math.round(tall);
  const p = photo.getContext('2d')!;
  if (lens) paintPhotograph(p, photo.width, photo.height, lens, night);
  else if (selfie?.quality) paintSelfie(p, photo.width, photo.height, selfie);
  c.drawImage(photo, 0, top);
  if (selfie && !selfie.quality) {
    c.fillStyle = '#8d9096';
    c.textAlign = 'center';
    c.font = `500 ${6.4 * u}px ${FONT}`;
    c.fillText('No front camera', w / 2, top + tall / 2);
  }

  const low = top + tall;
  const y = low + (h - low) * (year < 2013 ? 0.5 : 0.56);
  const r = Math.min(9.5 * u, (h - low) * 0.32);
  c.lineWidth = 1.1 * u;
  c.strokeStyle = '#fff';
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(w / 2, y, r, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(w / 2, y, r * 0.8, 0, Math.PI * 2);
  c.fill();
  // The last picture taken, in the corner.
  c.save();
  c.beginPath();
  c.roundRect(12 * u, y - r * 0.72, r * 1.44, r * 1.44, year < 2013 ? u : r * 0.3);
  c.clip();
  c.drawImage(photo, 12 * u, y - r * 0.9, r * 1.44, r * 1.92);
  c.restore();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const sized = zooms.map(({ label, on }) => {
    c.font = `600 ${(on ? 4.6 : 4) * u}px ${FONT}`;
    // Round for a number, longer for a word.
    const tall = (on ? 12.4 : 10.8) * u;
    return {
      label,
      on,
      font: c.font,
      tall,
      wide: Math.max(tall, c.measureText(label).width + 5 * u),
    };
  });
  const gap = 1.6 * u;
  let x = (w - sized.reduce((sum, z) => sum + z.wide + gap, -gap)) / 2;
  const middle = low - 9.5 * u;
  for (const { label, on, font, tall, wide } of sized) {
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.beginPath();
    c.roundRect(x, middle - tall / 2, wide, tall, tall / 2);
    c.fill();
    c.fillStyle = on ? '#ffd54a' : '#fff';
    c.font = font;
    c.fillText(label, x + wide / 2, middle + 0.2 * u);
    x += wide + gap;
  }
}
