import { TIME } from '../../../three/phone/fronts/face';
import { paintPaper } from '../../../three/phone/screenFace';
import { type App, type AppId, APPS, apps } from './apps';
import { type Rect, write } from './dress';
import { tile } from './icons';
import type { Phone } from './machine';
import { cloth, drawStrip, inside, type Sheet } from './page';

/** How many stand beside each other. The last row is the shelf, which is a little darker. */
const ACROSS = 4;
const [SHELF, ROW] = [29, 30];

/** Where they stand: at the lower end, where a thumb gets to them. */
function placesOn({ w, h, u }: Sheet) {
  const each = (w - 6 * u) / ACROSS;
  const rows = Math.ceil(APPS.length / ACROSS);
  return APPS.map((id, i) => {
    const row = Math.floor(i / ACROSS);
    const last = row === rows - 1;
    const box: Rect = {
      x: 3 * u + each * (i % ACROSS),
      y: last ? h - SHELF * u : h - (SHELF + 2 + (rows - 1 - row) * ROW) * u,
      w: each,
      h: 24 * u,
    };
    return { id, x: box.x + each / 2, y: box.y + 9 * u, size: 15 * u, box };
  });
}

/** The wallpaper of the phone, painted once for each size. */
let paper: { key: string; canvas: HTMLCanvasElement } | null = null;
function wallpaper({ w, h, design }: Phone): HTMLCanvasElement {
  const { wallpaper: kind, wallpaperColour } = design.display;
  const key = [kind, wallpaperColour, w, h].join();
  if (paper?.key !== key) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [w, h];
    paintPaper(canvas.getContext('2d')!, w, h, design);
    paper = { key, canvas };
  }
  return paper.canvas;
}

const LIGHT = '#fffaf2';
const TODAY = ['12:30  Lunch with Priya', '15:00  Dentist'];

export function paintHome(phone: Phone, pressed: AppId | null = null) {
  const { c, w, h, u, top, dress } = phone;
  c.drawImage(wallpaper(phone), 0, 0);
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(10,8,14,0.5)');
  shade.addColorStop(0.45, 'rgba(10,8,14,0.12)');
  shade.addColorStop(1, 'rgba(10,8,14,0.42)');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);

  // The ribbon has been pulled, and only its end still shows beside the time.
  const left = 8 * u;
  if (dress.id === 'cloth') cloth(phone, 0, 0, w, Math.round(top + u));
  else {
    c.fillStyle = dress.dye(0);
    c.fillRect(left, top + 6 * u, 3 * u, 31 * u);
  }
  drawStrip(phone, LIGHT, false);
  const words = left + (dress.id === 'cloth' ? 0 : 8 * u);
  write(c, TIME, words - u, top + 22 * u, 23 * u, {
    weight: dress.id === 'margin' ? 400 : dress.bold,
    colour: LIGHT,
    narrow: dress.narrow,
  });
  TODAY.forEach((what, i) =>
    write(c, what, words, top + (30.5 + i * 7) * u, 5 * u, {
      weight: 600,
      colour: i ? 'rgba(255,250,242,0.8)' : LIGHT,
    }),
  );

  c.fillStyle = dress.id === 'cloth' ? 'rgba(20,14,10,0.55)' : 'rgba(12,9,16,0.34)';
  c.fillRect(0, h - (SHELF + 3) * u, w, (SHELF + 3) * u);
  for (const { id, x, y, size, box } of placesOn(phone)) {
    tile(c, dress, id, x, y, size, pressed === id);
    write(c, apps[id].name, x, box.y + 23 * u, 4.5 * u, {
      weight: 600,
      colour: LIGHT,
      align: 'center',
      narrow: dress.narrow,
      most: box.w - 1.5 * u,
    });
  }
}

/** The first page: everything there is to do on it. */
export function openHome(phone: Phone): App {
  let pressed: AppId | null = null;
  const at = (x: number, y: number) =>
    placesOn(phone).find(({ box }) => inside(box, x, y))?.id ?? null;
  return {
    tick: () => false,
    draw: () => paintHome(phone, pressed),
    touch(kind, x, y) {
      const on = at(x, y);
      if (kind === 'down') pressed = on;
      else if (kind === 'move') pressed = pressed && pressed === on ? on : null;
      else {
        if (pressed && pressed === on) phone.open(on);
        pressed = null;
      }
    },
  };
}
