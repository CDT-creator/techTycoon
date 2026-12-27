import { memo } from 'react';
import type { Panel } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import { paintWallpaper } from '../../../three/phone/screen';
import { area, block, oval, type Pen, upright } from './brushes';
import { blank, Painted } from './painted';

/** Reflections off the glass, as a share of the light that falls on it. */
const MIRROR: Record<string, number> = { clearCoat: 0.012, paperGlass: 0.024 };
const glareOf = (lux: number, glass: string) => (lux * (MIRROR[glass] ?? 0.045)) / Math.PI;

/** How many times brighter white is than the glare on the glass. */
export const contrastIn = (nits: number, lux: number, glass: string) => {
  const glare = glareOf(lux, glass);
  return (nits + glare) / (glare + 0.5);
};
const readable = (contrast: number) =>
  contrast > 9
    ? 'Easy to read'
    : contrast > 3
      ? 'Readable'
      : contrast > 1.7
        ? 'Hard to read'
        : 'Lost in glare';

export type PlaceId = 'cinema' | 'office' | 'beach';
interface Place {
  id: PlaceId;
  name: string;
  /** Light falling on the phone. */
  lux: number;
  /** Nits that look white to an eye used to the place. */
  white: number;
  /** What the glare is tinted with. */
  tint: [number, number, number];
  /** Painted a few dots large and enlarged, which puts it far out of focus. */
  paint(c: Pen): void;
}

/** From dark to bright. Each is 24 wide and 30 tall. */
export const PLACES: Place[] = [
  {
    id: 'cinema',
    name: 'Cinema',
    lux: 2,
    white: 60,
    tint: [120, 140, 190],
    paint(c) {
      c.fillStyle = upright(c, 0, 30, [0, '#1a1330'], [0.5, '#120b18'], [1, '#050306']);
      c.fillRect(0, 0, 24, 30);
      area(c, 'rgba(120,150,220,0.25)', 'M12 0 0 14V30H24V14Z');
      block(c, '#a9bfe6', 2, 2, 20, 8);
      area(c, '#5a76b4', 'M2 10 9 4 14 8 22 3V10Z');
      for (let row = 0; row < 3; row++)
        for (let i = -1; i < 6; i++)
          oval(c, ['#2a0f16', '#1c0a10', '#0c0508'][row]!, i * 5 + row * 2, 17 + row * 5, 2, 2.6);
      block(c, '#3a0f18', 0, 19, 24, 2);
      block(c, '#24090f', 0, 24, 24, 3);
    },
  },
  {
    id: 'office',
    name: 'Office',
    lux: 400,
    white: 170,
    tint: [225, 215, 196],
    paint(c) {
      c.fillStyle = upright(c, 0, 30, [0, '#8a8272'], [0.6, '#a89c86'], [1, '#6d5b45']);
      c.fillRect(0, 0, 24, 30);
      block(c, '#dfeef4', 1, 1, 10, 13);
      block(c, '#8fb7a4', 1, 9, 10, 5);
      block(c, '#6d6657', 5.6, 1, 0.8, 13);
      block(c, '#33404a', 14, 7, 9, 7);
      block(c, '#6fa3c4', 14.6, 7.6, 7.8, 5.6);
      oval(c, '#3f7a4c', 13, 13, 2.2, 3);
      block(c, '#8f6c48', 0, 17, 24, 13);
      block(c, '#b08a5e', 0, 17, 24, 3);
      block(c, '#ece6da', 16, 20, 7, 6);
    },
  },
  {
    id: 'beach',
    name: 'Beach',
    lux: 60000,
    white: 8500,
    tint: [255, 246, 226],
    paint(c) {
      c.fillStyle = upright(c, 0, 13, [0, '#6cc3ec'], [1, '#dcf3f6']);
      c.fillRect(0, 0, 24, 30);
      block(c, '#2ba7b4', 0, 11, 24, 4);
      block(c, '#d8f4ee', 0, 14.4, 24, 1.4);
      c.fillStyle = upright(c, 15, 30, [0, '#fff0cc'], [1, '#e9c88c']);
      c.fillRect(0, 15.4, 24, 15);
      area(c, '#e2543c', 'M14 9C15 4 23 4 24 9Z');
      area(c, '#fff4e0', 'M17.500 8.800C18 5 20 5 20.500 8.800Z');
      block(c, '#f6f1e6', 18.7, 9, 0.6, 9);
      oval(c, '#c99a5b', 19, 18.4, 4, 0.8);
      oval(c, '#fffbe8', 4, 2.4, 3.4);
    },
  },
];

type Screen = Pick<PhoneDesign['display'], 'wallpaper' | 'wallpaperColour' | 'glass'> & {
  nits: number;
  panel: Panel;
};

/** Light from the screen or off the glass, as bright as it looks there: 0 is black and 1 is white. */
const seems = (nits: number, white: number) => Math.min(1, (nits / white) ** 0.45);

/** How the darkest and brightest parts of the screen look in a place. */
export function rangeIn({ lux, white }: Place, { nits, glass, panel }: Screen) {
  // Nobody runs a screen at full power in the dark, so there it settles near the room.
  const peak = Math.min(nits, white * 1.5);
  const leak = panel.kind === 'lcd' ? peak * (1 - panel.contrast) * 0.03 : 0;
  const glare = glareOf(lux, glass);
  return { black: seems(leak + glare, white), white: seems(peak + glare, white) };
}

/** What people would say about the screen there. In the dark it is all about black. */
export function saidIn(place: Place, { nits, glass, panel }: Screen): string {
  if (place.id !== 'cinema') return readable(contrastIn(nits, place.lux, glass));
  if (panel.kind === 'oled') return 'Black is black';
  return panel.contrast > 0.7
    ? 'Nearly black'
    : panel.contrast > 0.5
      ? 'Black is grey'
      : 'It glows';
}

function paintPlace(c: Pen, w: number, h: number, place: Place, screen: Screen) {
  const far = blank(24, 30);
  place.paint(far);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  // Twice, so the steps between the dots melt away.
  const soft = blank(72, 90);
  soft.imageSmoothingQuality = 'high';
  soft.drawImage(far.canvas, 0, 0, 72, 90);
  c.drawImage(soft.canvas, 0, 0, w, h);

  const [pw, ph] = [Math.round(w * 0.56), Math.round(h * 0.8)];
  const [x, y] = [(w - pw) / 2, h * 0.14];
  const lit = blank(pw, ph);
  paintWallpaper(lit, pw, ph, screen.wallpaper, screen.wallpaperColour);
  lit.fillStyle = '#fff';
  lit.textAlign = 'center';
  lit.font = `700 ${pw * 0.31}px "Instrument Sans Variable", sans-serif`;
  lit.fillText('10:24', pw / 2, ph * 0.29);
  lit.font = `500 ${pw * 0.1}px "Instrument Sans Variable", sans-serif`;
  lit.fillText('Thursday 9 April', pw / 2, ph * 0.4);
  // The eye has got used to the place; the screen has to keep up with it.
  const { black, white } = rangeIn(place, screen);
  const grey = Math.round(255 * Math.max(0, white - black));
  lit.globalCompositeOperation = 'multiply';
  lit.fillStyle = `rgb(${grey},${grey},${grey})`;
  lit.fillRect(0, 0, pw, ph);
  lit.globalCompositeOperation = 'lighter';
  lit.fillStyle = `rgb(${place.tint.map((v) => Math.round(v * black)).join()})`;
  lit.fillRect(0, 0, pw, ph);

  const edge = pw * 0.045;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.5)';
  c.shadowBlur = w * 0.09;
  c.shadowOffsetY = w * 0.02;
  block(c, '#0b0b0d', x - edge, y - edge, pw + edge * 2, h, pw * 0.15);
  c.restore();
  c.save();
  c.beginPath();
  c.roundRect(x, y, pw, h, pw * 0.11);
  c.clip();
  c.drawImage(lit.canvas, x, y);
  c.restore();
}

/** This screen in someone's hand somewhere, as an eye used to the place sees it. */
export const PlacePicture = memo(
  function PlacePicture({ place, screen }: { place: Place; screen: Screen }) {
    const { nits, glass, panel, wallpaper, wallpaperColour } = screen;
    return (
      <Painted
        name={`place ${place.id} ${nits} ${glass} ${panel.id} ${wallpaper} ${wallpaperColour}`}
        width={98}
        height={92}
        paint={(c, w, h) => paintPlace(c, w, h, place, screen)}
      />
    );
  },
  ({ screen: a }, { screen: b }) =>
    a.nits === b.nits &&
    a.glass === b.glass &&
    a.panel === b.panel &&
    a.wallpaper === b.wallpaper &&
    a.wallpaperColour === b.wallpaperColour,
);
