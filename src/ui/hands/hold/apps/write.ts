import { buzz } from '../../../../app/buzz';
import { sound } from '../../../../audio';
import { font } from '../../../../three/phone/fronts/face';
import { outlineOf, type Rect, rowsOf, write } from '../dress';
import type { Phone } from '../machine';
import { card, inside, page } from '../page';
import { letterKeys } from '../stand';
import type { App, Report } from '.';

/** The keyboard on the glass, row by row. The last one is the space bar and what sends it off. */
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM⌫', ' ↵'];
/** What Priya answers, one after another. */
const ANSWERS = [
  'You typed that yourself? On your own phone?',
  'I am telling everybody. Lunch at half past twelve.',
  'Which phone is this one? The good one?',
  'Do not type while you walk. I have seen you walk.',
  'I am at the table. Everybody here has a phone. Not one has yours.',
  'I have to work now. So do you.',
];
/** Seconds that she thinks about it. */
const THINKS = 1.6;
/** Nobody writes more than that at lunch. */
const LONGEST = 60;

/** A few lines to a friend: the shortest way to find out how late a phone answers a thumb. */
export function openWrite(phone: Phone): App {
  const { c, u, dress, design, feel } = phone;
  /** Real keys under the screen leave the glass to the words. */
  const real = letterKeys(design).length > 0;
  const talk: { mine: boolean; text: string }[] = [
    { mine: false, text: 'Is this the new phone? Write something.' },
  ];
  let text = '';
  let [since, typed] = [0, 0];
  let answers = 0;
  /** Seconds until she answers. */
  let due = 0;
  let down: string | null = null;
  let keys: { cap: string; box: Rect }[] = [];

  const press = (cap: string) => {
    if (cap === '⌫') text = text.slice(0, -1);
    else if (cap === '↵') return send();
    else if (cap !== '⇧' && text.length < LONGEST) {
      if (!typed) since = performance.now();
      typed += 1;
      // A sentence begins with a capital, and that is all it knows of grammar.
      text += /(^|[.!?] )$/.test(text) ? cap : cap.toLowerCase();
    }
    return undefined;
  };
  const send = () => {
    if (!text.trim()) return;
    talk.push({ mine: true, text: text.trim() });
    sound('pick');
    const minutes = Math.max(1000, performance.now() - since) / 60_000;
    const report: Report = {
      app: 'write',
      title: `${Math.round(typed / minutes)} letters a minute`,
      text: `Each one showed ${feel.delay} ms after your thumb.`,
    };
    text = '';
    typed = 0;
    due = THINKS;
    phone.done(report);
  };

  return {
    type: press,
    tick(dt) {
      if (due <= 0) return false;
      due -= dt;
      if (due <= 0) {
        talk.push({ mine: false, text: ANSWERS[answers++ % ANSWERS.length]! });
        sound('tick');
      }
      return true;
    },
    draw() {
      const box = page(phone, 'Priya');
      const floor = phone.h - (real ? 5 : 8) * u;
      const tall = real ? 0 : Math.min(15 * u, (floor - box.y) * 0.13);
      const line: Rect = { x: box.x, y: floor - tall * 4 - 15 * u, w: box.w, h: 12 * u };
      said({ ...box, h: line.y - 3 * u - box.y });
      card(phone, line);
      c.save();
      c.beginPath();
      c.rect(line.x, line.y, line.w, line.h);
      c.clip();
      // The end of a long line stays in sight.
      c.font = font(5.8 * u, 600);
      const over = Math.max(0, c.measureText(`${text}|`).width - line.w + 7 * u);
      write(c, `${text}|`, line.x + 3.5 * u - over, line.y + 8 * u, 5.8 * u, {
        weight: 600,
        colour: dress.ink,
      });
      c.restore();
      if (!real) keyboard(floor - tall * 4, tall);
    },
    touch(kind, x, y) {
      const on = keys.find(({ box }) => inside(box, x, y))?.cap ?? null;
      if (kind === 'down' && on) {
        down = on;
        buzz('key');
      } else if (kind === 'move' && down) down = on ?? down;
      else if (kind === 'up' && down) {
        press(down);
        down = null;
      }
    },
  };

  /** What has been said, the latest at the bottom. */
  function said({ x, y, w, h }: Rect) {
    c.save();
    c.beginPath();
    c.rect(x - 3 * u, y - 5 * u, w + 6 * u, h + 6 * u);
    c.clip();
    let low = y + h;
    const size = 5.4 * u;
    for (const { mine, text: words } of talk.toReversed()) {
      if (low < y - 30 * u) break;
      const rows = rowsOf(c, words, w * 0.74, size);
      const wide = Math.max(...rows.map((row) => c.measureText(row).width)) + 7 * u;
      const tall = rows.length * 7 * u + 5 * u;
      low -= tall;
      const box = { x: mine ? x + w - wide : x, y: low, w: wide, h: tall };
      if (dress.id === 'margin' && mine) {
        outlineOf(c, box, 4 * u);
        c.fillStyle = dress.dye(0);
        c.fill();
      } else card(phone, box, mine);
      rows.forEach((row, i) =>
        write(c, row, box.x + 3.5 * u, low + (7.4 + i * 7) * u, size, {
          colour:
            mine && dress.id !== 'cloth' && dress.id !== 'satin' && dress.id !== 'slips'
              ? dress.onDye
              : dress.ink,
        }),
      );
      low -= 3 * u;
    }
    c.restore();
  }

  function keyboard(top: number, tall: number) {
    const { w, h } = phone;
    c.fillStyle = dress.dark
      ? 'rgba(255,255,255,0.07)'
      : dress.id === 'cloth'
        ? '#d9ccab'
        : dress.tone(0.84, 0.18);
    c.fillRect(0, top - 1.5 * u, w, h);
    const wide = (w - 2 * u) / 10;
    keys = ROWS.flatMap((row, i) => {
      const caps = [...row];
      const widths = caps.map((cap) =>
        cap === ' ' ? wide * 6 : cap === '↵' ? wide * 3 : cap === '⌫' ? wide * 1.5 : wide,
      );
      let x = (w - widths.reduce((a, b) => a + b, 0)) / 2;
      return caps.map((cap, n) => {
        const box = { x, y: top + i * tall, w: widths[n]!, h: tall };
        x += widths[n]!;
        return { cap, box };
      });
    });
    for (const { cap, box } of keys) keyTop(cap, inset(box, 0.6 * u), down === cap);
    // The letter shows above the thumb that covers it.
    const on = keys.find((k) => k.cap === down);
    if (!on || on.cap === ' ' || on.cap === '↵') return;
    const { box } = on;
    keyTop(
      on.cap,
      { x: box.x - 2 * u, y: box.y - tall * 1.15, w: box.w + 4 * u, h: tall * 1.1 },
      true,
    );
  }
  function keyTop(cap: string, box: Rect, on: boolean) {
    const main = cap === '↵';
    outlineOf(c, box, dress.id === 'cloth' || dress.id === 'tape' ? 0 : 1.8 * u);
    c.fillStyle = main || on ? dress.dye(0) : dress.dark ? 'rgba(255,255,255,0.14)' : '#fffdf8';
    c.fill();
    const word = main ? 'Send' : cap === '⌫' ? '←' : cap === ' ' ? '' : cap;
    const size = Math.min(6.6 * u, box.h * 0.52);
    write(c, word, box.x + box.w / 2, box.y + box.h / 2 + size * 0.36, size, {
      weight: 600,
      colour: main || on ? dress.onDye : dress.ink,
      align: 'center',
    });
  }
}
const inset = ({ x, y, w, h }: Rect, by: number): Rect => ({
  x: x + by,
  y: y + by,
  w: w - 2 * by,
  h: h - 2 * by,
});
