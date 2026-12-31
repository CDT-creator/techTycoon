import { sound } from '../../../../audio';
import { along, type Curve } from '../../../../design/engineering/maths';
import { factsOf } from '../../../../design/worked';
import { paintPhotograph } from '../../../design/pictures/photographs';
import { type Rect, write } from '../dress';
import type { Phone } from '../machine';
import { drawStrip, inside } from '../page';
import type { App, Report } from '.';

/** Milliseconds from the shutter to the picture, and until the next one can be taken. */
const LATE: Curve = [
  [2007, 850],
  [2010, 520],
  [2014, 220],
  [2018, 80],
  [2026, 20],
];
const SAVES: Curve = [
  [2007, 2600],
  [2011, 1300],
  [2016, 450],
  [2026, 90],
];
/** Pictures of the harbour are painted no wider than this and enlarged. The sensor's own dots are larger. */
const WIDEST = 960;

/** How broad the harbour is painted beside its height, when an upright picture is cut out of it. */
const BROAD = 1.35;

/** The picture, the shutter, the key for day and night, the last picture and the lenses. */
function placesOn({ w, h, u, left, top, lies }: Phone) {
  if (lies) {
    const side = 30 * u;
    const x = w - side + 5 * u;
    const view: Rect = { x: left, y: 0, w: w - side - left, h };
    return {
      lies,
      view,
      shutter: { x, y: h / 2 - 10 * u, w: 20 * u, h: 20 * u },
      sun: { x, y: 6 * u, w: 20 * u, h: 13 * u },
      print: { x: x + 2 * u, y: h - 24 * u, w: 16 * u, h: 16 * u },
      zooms: { x: view.x + view.w / 2, y: h - 20 * u },
    };
  }
  const low = 40 * u;
  // Three by four, as pictures are, as long as there is room for it.
  const tall = Math.min(h - top - low, (w * 4) / 3);
  const view: Rect = { x: 0, y: top + (h - top - low - tall) / 2, w, h: tall };
  const y = h - low / 2 - 3 * u;
  return {
    lies,
    view,
    shutter: { x: w / 2 - 10 * u, y: y - 10 * u, w: 20 * u, h: 20 * u },
    sun: { x: w - 28 * u, y: y - 6.5 * u, w: 20 * u, h: 13 * u },
    print: { x: 10 * u, y: y - 8 * u, w: 16 * u, h: 16 * u },
    zooms: { x: w / 2, y: view.y + view.h - 16 * u },
  };
}

/** The camera at the harbour: every lens it has, by day and by night, with the shutter as late as it is. */
export function openCamera(phone: Phone): App {
  const { c, u, design } = phone;
  const { year, lenses } = factsOf(design);
  const order = lenses.map((_, i) => i).toSorted((a, b) => lenses[a]!.zoom - lenses[b]!.zoom);
  const kept = new Map<string, HTMLCanvasElement>();
  let at = 0;
  let night = false;
  let time = 0;
  /** Counts down to the picture, then through its saving. */
  let late = 0;
  let saves = 0;
  let flash = 0;
  let last: HTMLCanvasElement | null = null;
  let taken = 0;

  const steady = /steady/.test(lenses[0]!.name);
  /** Everything has its place anew when the phone is turned. */
  let places = placesOn(phone);
  const lay = () => {
    if (places.lies !== phone.lies) places = placesOn(phone);
    return places;
  };
  const seen = () => {
    const { view, lies } = lay();
    const lens = lenses[at]!;
    const key = `${at} ${night} ${lies}`;
    let picture = kept.get(key);
    if (!picture) {
      const wide = Math.min(WIDEST, Math.round(view.w * 1.08));
      const pen = document.createElement('canvas').getContext('2d')!;
      [pen.canvas.width, pen.canvas.height] = [wide, Math.round((wide * view.h) / view.w)];
      if (lies) paintPhotograph(pen, wide, pen.canvas.height, lens, night);
      else {
        // The harbour is painted broad. An upright picture is cut out of its middle.
        const broad = document.createElement('canvas').getContext('2d')!;
        const tall = pen.canvas.height;
        [broad.canvas.width, broad.canvas.height] = [Math.round(tall * BROAD), tall];
        paintPhotograph(broad, broad.canvas.width, tall, lens, night);
        pen.drawImage(broad.canvas, Math.round((wide - broad.canvas.width) / 2), 0);
      }
      kept.set(key, (picture = pen.canvas));
    }
    return picture;
  };
  const zoom = (i: number): Rect => {
    const { x, y } = lay().zooms;
    const wide = 15 * u;
    const all = order.length * (wide + 2 * u);
    return { x: x - all / 2 + i * (wide + 2 * u), y, w: wide, h: 12 * u };
  };
  const take = () => {
    taken += 1;
    flash = 1;
    last = seen();
    saves = along(year, ...SAVES) / 1000;
    sound('lock');
    if (taken > 1) return;
    const lens = lenses[at]!;
    const report: Report = {
      app: 'camera',
      title: `${lens.megapixels}\u00a0MP of a harbour ${night ? 'at night' : 'in daylight'}`,
      text: `${lens.name}. The shutter came ${Math.round(along(year, ...LATE))} ms after your finger, and the next picture had to wait ${(along(year, ...SAVES) / 1000).toFixed(1)} s.`,
    };
    phone.done(report);
  };

  return {
    load: 0.35,
    tick(dt) {
      time += dt;
      flash = Math.max(0, flash - dt * 3);
      saves = Math.max(0, saves - dt);
      if (late > 0) {
        late -= dt;
        if (late <= 0) take();
      }
      return true;
    },
    draw() {
      const { view, shutter, sun, print } = lay();
      c.fillStyle = '#000';
      c.fillRect(0, 0, phone.w, phone.h);
      if (!phone.lies) drawStrip(phone, '#fff');
      // No hand is quite still. A lens that steadies itself is stiller.
      const shake = (steady ? 0.35 : 1.4) * u;
      const [dx, dy] = [
        Math.sin(time * 1.3) * shake + Math.sin(time * 3.7) * shake * 0.3,
        Math.cos(time * 1.7) * shake,
      ];
      c.save();
      c.beginPath();
      c.rect(view.x, view.y, view.w, view.h);
      c.clip();
      c.drawImage(seen(), view.x - 3 * u + dx, view.y - 3 * u + dy, view.w + 6 * u, view.h + 6 * u);
      if (flash) {
        const lit = night && design.camera.flash !== 'none';
        c.fillStyle = lit ? `rgba(255,250,235,${flash * 0.9})` : `rgba(0,0,0,${flash})`;
        c.fillRect(view.x, view.y, view.w, view.h);
      }
      c.restore();
      if (order.length > 1)
        order.forEach((index, i) => {
          const box = zoom(i);
          const on = index === at;
          c.fillStyle = on ? '#ffd54a' : 'rgba(0,0,0,0.5)';
          c.beginPath();
          c.roundRect(box.x, box.y, box.w, box.h, box.h / 2);
          c.fill();
          const lens = lenses[index]!;
          write(
            c,
            lens.type === 'wide' ? '1' : `${Number(lens.zoom.toFixed(1))}`,
            box.x + box.w / 2,
            box.y + 8.2 * u,
            6 * u,
            {
              weight: 650,
              colour: on ? '#1a1a1a' : '#fff',
              align: 'center',
            },
          );
        });
      write(c, night ? 'Night' : 'Day', sun.x + sun.w / 2, sun.y + 9 * u, 6 * u, {
        weight: 650,
        colour: '#fff',
        align: 'center',
      });
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.lineWidth = 0.5 * u;
      c.strokeRect(sun.x, sun.y, sun.w, sun.h);
      const [x, y] = [shutter.x + shutter.w / 2, shutter.y + shutter.h / 2];
      c.lineWidth = 1.3 * u;
      c.strokeStyle = '#fff';
      c.beginPath();
      c.arc(x, y, 10 * u, 0, 7);
      c.stroke();
      c.fillStyle = late > 0 || saves > 0 ? '#8d8d92' : '#fff';
      c.beginPath();
      c.arc(x, y, 7.8 * u, 0, 7);
      c.fill();
      if (last) {
        const box = print;
        const [broad, tall] = [last.width, last.height];
        const side = Math.min(broad, tall);
        c.drawImage(
          last,
          (broad - side) / 2,
          (tall - side) / 2,
          side,
          side,
          box.x,
          box.y,
          box.w,
          box.h,
        );
        if (saves > 0) {
          c.fillStyle = 'rgba(0,0,0,0.6)';
          c.fillRect(box.x, box.y, box.w, box.h);
          write(c, 'Saving', box.x + box.w / 2, box.y + box.h / 2 + 1.5 * u, 4.4 * u, {
            weight: 600,
            colour: '#fff',
            align: 'center',
          });
        }
      }
    },
    touch(kind, x, y) {
      if (kind !== 'down') return;
      const { shutter, sun } = lay();
      const lens = order.find((_, i) => order.length > 1 && inside(zoom(i), x, y, u));
      if (lens !== undefined) {
        at = lens;
        sound('tick');
      } else if (inside(sun, x, y, 3 * u)) {
        night = !night;
        sound('tick');
      } else if (inside(shutter, x, y, 5 * u) && late <= 0 && saves <= 0)
        late = Math.max(0.001, along(year, ...LATE) / 1000);
    },
  };
}
