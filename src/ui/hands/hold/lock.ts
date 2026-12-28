import type { Look } from '../../../design/selwick';
import { type Face, font, ribbon, TIME, unitOf } from '../../../three/phone/fronts/face';
import { paintFace } from '../../../three/phone/screenFace';
import type { App } from './apps';
import { button, inside } from './page';
import { outlineOf, type Pen, type Rect, write } from './dress';
import { paintHome } from './home';
import type { Phone } from './machine';

/** Where the ribbon of each look hangs on a screen that lies: its middle, its width and its end, in units of the look. */
const HANGS: Record<
  Look['id'],
  (h: number, u: number) => [middle: number, wide: number, end: number]
> = {
  cloth: (h, u) => [10.5 * u, 9 * u, Math.min(h * 0.44, 66 * u)],
  satin: (h, u) => [14.5 * u, 14 * u, Math.min(h * 0.4, 62 * u)],
  tape: (h, u) => [20 * u, 27 * u, Math.min(h * 0.42, 72 * u)],
  margin: (h, u) => [17 * u, 4.6 * u, Math.min(h * 0.32, 56 * u)],
  slips: (h, u) => [14 * u, 11 * u, Math.min(h * 0.27, 58 * u) + 59 * u],
  // It is threaded through the nought, so the figures say where. See `sewn`.
  loom: () => [0, 0, 0],
};
/** The place of the silk in the figures of 2023, by the same measures as `fronts/loom.ts`. */
function sewn(c: Pen, w: number, h: number): [middle: number, wide: number, end: number] {
  c.font = font(100, 600);
  const size = Math.min((w * 88) / c.measureText(TIME).width, h * 0.24);
  c.font = font(size, 600);
  const [all, one, nought] = [TIME, '1', '0'].map((s) => c.measureText(s).width) as [
    number,
    number,
    number,
  ];
  return [(w - all) / 2 + one + nought / 2, nought * 0.42, h * 0.15 + size * 1.34];
}
/** From this share of the way the page comes down by itself. */
const ENOUGH = 0.3;
/** Seconds that each way of opening takes, once a finger or a face is there. */
const READS = {
  pin: 0,
  home: 0.55,
  rear: 0.4,
  side: 0.3,
  underScreen: 0.75,
  face: 0.6,
  faceAndUnder: 0.45,
};
/** Milliseconds between two tugs at the ribbon, and seconds that one takes. */
const TUGS = 4500;
const TUG = 0.45;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/**
 * The lock screen, painted by the hand that paints it on the 3D phone. The ribbon is pulled as in a paper
 * diary, and the page comes down with it. Then the phone wants to know who is there, in the way it was given.
 */
export function openLock(phone: Phone, opened: () => void): App {
  const { c, w, h, u, design, dress } = phone;
  const { unlock } = design.inside;
  const cover = paintFace(
    { ...design, display: { ...design.display, cutout: 'none' } },
    w,
    h,
  ).canvas;
  const below = document.createElement('canvas');
  [below.width, below.height] = [w, h];
  paintHome({ ...phone, c: below.getContext('2d')! });
  const unit = unitOf(w, h);
  const [middle, wide, end] = dress.id === 'loom' ? sewn(c, w, h) : HANGS[dress.id](h, unit);

  /** How far the page has come down, and where the finger took hold of it. */
  let pulled = 0;
  let speed = 0;
  let hold: number | null = null;
  let nudge = 0;
  let asked = false;
  let read = 0;
  let typed = 0;

  // A little tug now and then says that it can be pulled.
  const tugs = setInterval(() => {
    if (hold !== null || pulled || asked) return;
    nudge = 0;
    phone.wake();
  }, TUGS);
  const done = () => {
    clearInterval(tugs);
    opened();
  };

  const seal: Rect = { x: w / 2 - 14 * u, y: h * 0.79 - 14 * u, w: 28 * u, h: 28 * u };
  const under = unlock === 'underScreen' || unlock === 'faceAndUnder';
  const ask = () => {
    asked = true;
    read = unlock === 'pin' ? 0 : READS[unlock];
  };

  return {
    tick(dt) {
      nudge += dt;
      if (asked) {
        if (unlock === 'pin') return false;
        read -= dt;
        if (read <= 0) done();
        return true;
      }
      if (hold !== null) return false;
      const goal = pulled > ENOUGH * h ? h : 0;
      speed += ((goal - pulled) * 120 - speed * 21) * dt;
      pulled = Math.min(h, Math.max(0, pulled + speed * dt));
      if (goal && pulled > h * 0.985) {
        pulled = h;
        ask();
      }
      return pulled > 0.5 || nudge < TUG;
    },
    draw() {
      c.drawImage(cover, 0, 0);
      const tug = nudge < TUG ? Math.sin((nudge / TUG) * Math.PI) * 3 * u : 0;
      const down = pulled > 0.5 ? pulled : tug;
      if (down > 0.5) {
        c.drawImage(below, 0, 0, w, h, 0, down - h, w, h);
        c.fillStyle = 'rgba(0,0,0,0.28)';
        c.fillRect(0, down, w, Math.max(1, u));
        hang(phone, cover, middle, wide, end, down);
      }
      if (asked && unlock === 'pin') keypad(phone, typed);
      else if (asked) reading(phone, 1 - read / READS[unlock], under);
    },
    close: () => clearInterval(tugs),
    key(which) {
      // A finger that is read on a key opens the phone from there.
      if (asked || unlock !== (which === 'home' ? 'home' : 'side')) return false;
      phone.wake();
      ask();
      return true;
    },
    touch(kind, x, y) {
      if (asked) {
        if (unlock !== 'pin' || kind !== 'down') return;
        if (KEYS.some((_, i) => inside(keyBox(phone, i), x, y, u))) typed++;
        if (typed >= 4) done();
        return;
      }
      if (kind === 'down') {
        if (under && inside(seal, x, y)) return ask();
        hold = y - pulled;
        speed = 0;
      } else if (kind === 'move' && hold !== null) pulled = Math.min(h, Math.max(0, y - hold));
      else if (kind === 'up') {
        // A tap shows how it goes, and opens nothing.
        if (pulled < 2) nudge = 0;
        hold = null;
      }
    },
  };
}

/** The ribbon from its first thread to the finger, cut out of the cover so that it keeps its own weave. */
function hang(
  { c, u, dress }: Phone,
  cover: HTMLCanvasElement,
  middle: number,
  wide: number,
  end: number,
  down: number,
) {
  if (dress.id === 'loom') return silk();
  c.save();
  ribbon({ c } as Face, middle, wide, end + down);
  c.clip();
  const from = middle - wide / 2;
  // Its upper part is stretched, and its end, with the arrow on it, stays as it is.
  const whole = end * 0.35;
  c.drawImage(cover, from, 0, wide, whole, from, 0, wide, down + whole);
  c.drawImage(cover, from, whole, wide, end - whole, from, down + whole, wide, end - whole);
  c.restore();

  /** On the cover it winds through the figures, so there is no whole one to cut out. */
  function silk() {
    const { dye, onDye } = dress;
    ribbon({ c } as Face, middle, wide, end + down);
    const sheen = c.createLinearGradient(0, 0, 0, end + down);
    for (let i = 0; i <= 14; i++) {
      const wave = Math.sin(i * 0.95 + 0.4);
      sheen.addColorStop(i / 14, dye(0.13 * wave, 1.1 - 0.15 * wave, 14 * wave));
    }
    c.fillStyle = sheen;
    c.fill();
    c.strokeStyle = onDye;
    c.lineWidth = 0.9 * u;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(middle - 1.4 * u, end + down - wide * 0.8);
    c.lineTo(middle, end + down - wide * 0.7);
    c.lineTo(middle + 1.4 * u, end + down - wide * 0.8);
    c.stroke();
  }
}

function keyBox({ w, h, u }: Phone, i: number): Rect {
  const [wide, tall, gap] = [18 * u, 22 * u, 3 * u];
  const left = (w - 5 * wide - 4 * gap) / 2;
  return {
    x: left + (i % 5) * (wide + gap),
    y: h * 0.42 + Math.floor(i / 5) * (tall + gap),
    w: wide,
    h: tall,
  };
}
/** Any four will do. */
function keypad(phone: Phone, typed: number) {
  const { c, w, h, u, dress } = phone;
  c.fillStyle = dress.dark
    ? dress.tone(0.12, 0.4)
    : dress.id === 'cloth' || dress.id === 'satin'
      ? '#f3ead4'
      : '#fbfaf8';
  c.fillRect(0, 0, w, h);
  write(c, 'Your code', w / 2, 15 * u, 8 * u, { weight: 650, colour: dress.ink, align: 'center' });
  write(c, 'Any four. Most people pick 1234.', w / 2, 23 * u, 5 * u, {
    colour: dress.soft,
    align: 'center',
  });
  for (let i = 0; i < 4; i++) {
    outlineOf(c, { x: w / 2 + (i - 2) * 8 * u + 2 * u, y: 28 * u, w: 4 * u, h: 4 * u }, 9 * u);
    c.fillStyle = i < typed ? dress.dye(0) : dress.line;
    c.fill();
  }
  KEYS.forEach((key, i) => button(phone, keyBox(phone, i), key));
}

/** A finger or a face is being read: a ring that closes. */
function reading({ c, w, h, u, dress }: Phone, share: number, under: boolean) {
  const [x, y] = under ? [w / 2, h * 0.79] : [w / 2, h * 0.5];
  if (!under) {
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(0, 0, w, h);
  }
  c.lineCap = 'round';
  c.lineWidth = 1.8 * u;
  c.strokeStyle = 'rgba(255,255,255,0.3)';
  c.beginPath();
  c.arc(x, y, 14 * u, 0, 7);
  c.stroke();
  c.strokeStyle = dress.dye(0.12);
  c.beginPath();
  c.arc(x, y, 14 * u, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0, share)));
  c.stroke();
}
