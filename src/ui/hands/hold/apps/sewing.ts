/**
 * The rules of Buttonhole, without a picture. Buttons come along on a moving cloth, and the needle has to
 * go through one of their holes. Lengths are hundredths of the height of the screen, so the game is the
 * same on every phone. Only how well one can play it differs, and that is the phone's doing.
 */
export interface Button {
  /** Where it lies along the thread, and up and down when it does not swing. */
  at: number;
  y: number;
  size: number;
  /** Two or four holes, at this distance from the middle, and the size of each. */
  holes: 2 | 4;
  apart: number;
  hole: number;
  /** How far it swings up and down, and how fast it turns. */
  swing: number;
  turns: number;
  kind: number;
  state: 'free' | 'sewn' | 'clean' | 'missed';
  /** Where the needle went through. */
  through: number;
}
export interface Sewing {
  /** How much thread has run out, and how fast it runs. */
  run: number;
  y: number;
  /** Where the finger wants the needle. */
  goal: number;
  time: number;
  buttons: Button[];
  sewn: number;
  streak: number;
  /** Clean ones without a break. */
  clean: number;
  /** Needles left, the one in use included. */
  needles: number;
  over: boolean;
}
/** What a moment of play brought, for sounds and sparks. */
export type Stitch = { what: 'sewn' | 'clean' | 'missed' | 'needle'; button: Button };

export const NEEDLES = 3;
/** So many in a row bring a fresh needle. */
export const FRESH = 12;
/** Buttons on each bolt of cloth. The next one is harder. */
export const BOLT = 10;
const [TOP, LOW] = [20, 82];

export const speedAt = (sewn: number) => Math.min(150, 62 + sewn * 1.9);
/** Holes get smaller, down to what a finger can still find. */
const holeAt = (sewn: number) => Math.max(5.4, 9.5 - sewn * 0.09);

export function begin(roll: () => number): Sewing {
  const sewing: Sewing = {
    run: 0,
    y: 50,
    goal: 50,
    time: 0,
    buttons: [],
    sewn: 0,
    streak: 0,
    clean: 0,
    needles: NEEDLES,
    over: false,
  };
  return { ...sewing, buttons: supplied(sewing, roll) };
}

/** Always a few buttons ahead, each within reach of the one before it. */
function supplied({ buttons, sewn, run }: Sewing, roll: () => number): Button[] {
  const list = buttons.filter((b) => b.at > run - 120);
  let last = list.at(-1);
  while (!last || last.at < run + 420) {
    const count = sewn + list.filter((b) => b.state === 'free').length;
    const hole = holeAt(count);
    const gap = 92 + roll() * 34 + Math.max(0, 40 - count * 2);
    const from = last?.y ?? 50;
    // Up or down, but never further than a calm hand gets in that time.
    const reach = Math.min(44, gap * 0.36);
    const y = Math.min(LOW, Math.max(TOP, from + (roll() * 2 - 1) * reach));
    const holes = count > 5 && roll() < 0.5 ? 4 : 2;
    last = {
      at: (last?.at ?? 60) + gap,
      y,
      size: hole * 2.75,
      holes,
      apart: hole * 1.25,
      hole,
      swing: count >= BOLT && roll() < 0.6 ? 4 + roll() * Math.min(9, count * 0.25) : 0,
      turns: count >= 2 * BOLT && roll() < 0.6 ? (roll() - 0.5) * 2.4 : 0,
      kind: Math.floor(roll() * 5),
      state: 'free',
      through: 0,
    };
    list.push(last);
  }
  return list;
}

export const heightOf = (b: Button, time: number) =>
  b.y + b.swing * Math.sin(time * 1.9 + b.at * 0.05);
export const angleOf = (b: Button, time: number) => b.turns * time;

/** The heights of the holes that the needle can meet, as the button hangs now. */
export function holesOf(b: Button, time: number): number[] {
  const middle = heightOf(b, time);
  const angle = angleOf(b, time);
  if (b.holes === 2) return [-1, 1].map((side) => middle + side * b.apart * Math.cos(angle));
  return [0.25, 0.75, 1.25, 1.75].map(
    (part) => middle + b.apart * 1.2 * Math.sin(angle + part * Math.PI),
  );
}

/** How much of the way to the finger the needle goes in a second. It never quite jumps. */
const FOLLOWS = 24;

export function sew(sewing: Sewing, dt: number, roll: () => number): [Sewing, Stitch[]] {
  if (sewing.over) return [sewing, []];
  const { sewn, run } = sewing;
  const time = sewing.time + dt;
  const next: Sewing = {
    ...sewing,
    time,
    run: run + speedAt(sewn) * dt,
    y: sewing.y + (sewing.goal - sewing.y) * (1 - Math.exp(-FOLLOWS * dt)),
  };
  const news: Stitch[] = [];
  next.buttons = sewing.buttons.map((b) => {
    if (b.state !== 'free' || b.at > next.run) return b;
    // A slow phone moves the cloth a good way between two pictures, so ask where the needle was just then.
    const share = (b.at - run) / Math.max(next.run - run, 1e-6);
    const y = sewing.y + (next.y - sewing.y) * share;
    const off = Math.min(...holesOf(b, time - dt * (1 - share)).map((h) => Math.abs(h - y)));
    const met = off < b.hole;
    const clean = off < b.hole * 0.38;
    const state = met ? (clean ? 'clean' : 'sewn') : 'missed';
    const button: Button = { ...b, state, through: y };
    news.push({ what: state, button });
    if (met) {
      next.sewn += 1;
      next.streak += 1;
      next.clean = clean ? next.clean + 1 : 0;
      if (next.streak % FRESH === 0 && next.needles < NEEDLES) {
        next.needles += 1;
        news.push({ what: 'needle', button });
      }
    } else {
      next.streak = 0;
      next.clean = 0;
      next.needles -= 1;
      next.over = next.needles <= 0;
    }
    return button;
  });
  next.buttons = supplied(next, roll);
  return [next, news];
}
