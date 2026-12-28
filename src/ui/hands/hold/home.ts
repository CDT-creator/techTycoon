import { TIME } from '../../../three/phone/fronts/face';
import { paintPaper } from '../../../three/phone/screenFace';
import { type App, type AppId, APPS, apps } from './apps';
import { type Rect, write } from './dress';
import { tile } from './icons';
import type { Phone } from './machine';
import { cloth, inside, type Sheet } from './page';

/** Where the six stand: three across, two down, clear of the hole and of the ribbon. */
function placesOn({ w, h, u, hole, dress }: Sheet) {
  const left = Math.max(hole, 0) + (dress.id === 'cloth' ? 24 : 40) * u;
  const right = w - 6 * u;
  const [across, down] = [(right - left) / 3, (h - 12 * u) / 2];
  const size = Math.min(down * 0.6, across * 0.66);
  return APPS.map((id, i) => ({
    id,
    x: left + across * ((i % 3) + 0.5),
    y: 9 * u + down * (Math.floor(i / 3) + 0.5) - 4 * u,
    size,
    box: {
      x: left + across * (i % 3),
      y: 9 * u + down * Math.floor(i / 3),
      w: across,
      h: down,
    } as Rect,
  }));
}

/** The wallpaper of a phone as it lies, painted once for each size. */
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

export function paintHome(phone: Phone, pressed: AppId | null = null) {
  const { c, w, h, u, hole, dress } = phone;
  c.drawImage(wallpaper(phone), 0, 0);
  const shade = c.createLinearGradient(0, 0, w * 0.55, 0);
  shade.addColorStop(0, 'rgba(10,8,14,0.55)');
  shade.addColorStop(1, 'rgba(10,8,14,0.22)');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  const light = '#fffaf2';
  if (dress.id === 'cloth') {
    cloth(phone, 0, 0, 20 * u, h);
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.fillRect(20 * u, 0, Math.max(1, Math.round(0.35 * u)), h);
    write(c, TIME, 10 * u, 14 * u, 7 * u, { weight: 700, colour: '#f3ead4', align: 'center' });
  } else {
    const x = Math.max(hole + 3 * u, 7 * u);
    c.fillStyle = dress.dye(0);
    c.fillRect(x, 0, 5 * u, 15 * u);
    write(c, TIME, x - 0.6 * u, 42 * u, 17 * u, {
      weight: dress.id === 'margin' ? 400 : dress.bold,
      colour: light,
      narrow: dress.narrow,
      most: 34 * u,
    });
    write(c, 'Today', x, 51 * u, 6 * u, { weight: 600, colour: light });
    write(c, '12:30  Lunch', x, 59 * u, 5 * u, { colour: 'rgba(255,250,242,0.8)' });
    write(c, '15:00  Dentist', x, 66 * u, 5 * u, { colour: 'rgba(255,250,242,0.8)' });
  }
  for (const { id, x, y, size } of placesOn(phone)) {
    tile(c, dress, id, x, y, size, pressed === id);
    write(c, apps[id].name, x, y + size / 2 + 8.4 * u, 5.8 * u, {
      weight: 600,
      colour: light,
      align: 'center',
      narrow: dress.narrow,
    });
  }
}

/** The first page: six things to do. */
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
