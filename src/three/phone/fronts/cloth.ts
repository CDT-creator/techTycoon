import { canvas } from '../papers/sheet';
import { type Face, type Front, type Hang, ribbon, say, status, TIME } from './face';

const CREAM = '#f3ead4';

const endOf = ({ h, u }: Pick<Face, 'h' | 'u'>) => Math.round(Math.min(h * 0.44, u * 66));

/**
 * 2007: the cover of an exercise book, for 320 lines and few colours. A cloth spine and
 * a paper label, all with hard edges, because nothing on such a screen can be soft.
 */
export const cloth: Front = { low: (on) => endOf(on) + on.u * 4, hangs, paint };
const spineOf = (u: number) => Math.round(u * 21);
function hangs(on: Pick<Face, 'h' | 'u'>): Hang {
  return { middle: Math.round(spineOf(on.u) * 0.5), wide: Math.round(on.u * 9), end: endOf(on) };
}
function paint(f: Face) {
  const { c, w, h, u, tone, dye, day } = f;
  const dot = Math.max(1, Math.round(u * 0.35));
  const spine = spineOf(u);
  const head = Math.round(u * 10);
  const block = (x: number, y: number, wide: number, tall: number, fill: typeof c.fillStyle) => {
    c.fillStyle = fill;
    c.fillRect(Math.round(x), Math.round(y), Math.round(wide), Math.round(tall));
  };

  const threads = clothOf(f, dot);
  block(0, 0, w, head, threads);
  block(0, 0, spine, h, threads);
  // The groove where the cloth meets the cover.
  block(spine, head, dot, h, 'rgba(0,0,0,0.5)');
  block(spine, head, w, dot, 'rgba(0,0,0,0.5)');
  status({ ...f, corner: { x: f.corner.x, y: head * 0.54 } }, u * 4.6, CREAM, true);

  const { middle, wide, end } = hangs(f);
  c.save();
  c.translate(dot * 2, dot * 2);
  ribbon(f, middle, wide, end);
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.fill();
  c.restore();
  c.save();
  ribbon(f, middle, wide, end);
  c.clip();
  block(0, 0, w, h, dye(0));
  block(middle - wide * 0.32, 0, dot * 2, h, dye(0.13, 0.9));
  block(middle + wide * 0.26, 0, wide, h, dye(-0.13));
  c.restore();
  // The title of a book runs down its spine.
  c.save();
  c.translate(middle + u * 2, end + u * 7);
  c.rotate(Math.PI / 2);
  say(f, 'Pull the ribbon', 0, u * 0.2, u * 5.8, { weight: 600, colour: CREAM });
  c.restore();

  const left = spine + u * 5;
  const across = w - left - u * 5;
  const top = head + u * 11;
  const tall = end - top + u * 4;
  c.save();
  c.translate(dot, dot * 2);
  label(f, left, top, across, tall, u * 4);
  c.fillStyle = 'rgba(0,0,0,0.4)';
  c.fill();
  c.restore();
  label(f, left, top, across, tall, u * 4);
  c.fillStyle = CREAM;
  c.fill();
  label(f, left + u * 2, top + u * 2, across - u * 4, tall - u * 4, u * 4);
  c.strokeStyle = dye(-0.12);
  c.lineWidth = dot;
  c.stroke();
  const ink = tone(0.26, 0.6);
  const centre = left + across / 2;
  const words = { colour: ink, align: 'center' } as const;
  const size = Math.min(across * 0.335, tall * 0.5);
  say(f, TIME, centre, top + tall * 0.56, size, { ...words, weight: 700 });
  block(left + u * 6, top + tall * 0.66, across - u * 12, dot, tone(0.55, 0.5));
  say(f, day, centre, top + tall * 0.84, u * 6.6, { ...words, weight: 600 });

  // A note stuck to the cover.
  const [note, deep] = [h - u * 19, u * 13];
  block(left + dot, note + dot * 2, across, deep, 'rgba(0,0,0,0.4)');
  block(left, note, across, deep, CREAM);
  block(left, note, u * 2.4, deep, dye(0));
  say(f, '1 message from Priya', left + u * 5.5, note + u * 8.5, u * 5.4, {
    weight: 600,
    colour: ink,
  });
}

/** Book cloth: threads over and under each other, four dots to the pattern. */
function clothOf({ c, tone }: Face, dot: number) {
  const t = canvas(dot * 4, dot * 4);
  const thread = (x: number, y: number, wide: number, tall: number, light: number) => {
    t.fillStyle = tone(light, 0.55, -8);
    t.fillRect(x * dot, y * dot, wide * dot, tall * dot);
  };
  thread(0, 0, 4, 4, 0.27);
  thread(0, 0, 2, 1, 0.33);
  thread(2, 2, 2, 1, 0.33);
  thread(1, 1, 1, 2, 0.22);
  thread(3, 3, 1, 1, 0.22);
  return c.createPattern(t.canvas, 'repeat')!;
}

/** The outline of a label on a school book, with a bite out of each corner. */
function label({ c }: Face, x: number, y: number, wide: number, tall: number, bite: number) {
  const [right, low, quarter] = [x + wide, y + tall, Math.PI / 2];
  c.beginPath();
  c.arc(x, y, bite, quarter, 0, true);
  c.arc(right, y, bite, quarter * 2, quarter, true);
  c.arc(right, low, bite, -quarter, quarter * 2, true);
  c.arc(x, low, bite, 0, -quarter, true);
  c.closePath();
}
