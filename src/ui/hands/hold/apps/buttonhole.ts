import { sound } from '../../../../audio';
import { best, keepBest } from '../best';
import { write } from '../dress';
import type { Phone } from '../machine';
import { button, card, inside } from '../page';
import type { App, Report } from '.';
import { BOLT, begin, FRESH, NEEDLES, sew, type Sewing } from './sewing';
import { clothsFor, drawButton, drawNeedle, drawThread } from './sewingPictures';

/** Where the needle stands along the screen. */
const NEEDLE = 0.3;
/** The needle goes this much further than the finger, so that a thumb need not cover the game. */
const REACH = 1.35;

interface Speck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  text?: string;
}

/**
 * One thread and too many buttons. A finger leads the needle, the cloth runs by, and the ribbon follows. On a phone
 * that stands the needle climbs, on one that lies it goes to the right, and turning it does not stop the game.
 * It shows how evenly a phone draws, how late it answers, and how warm it gets.
 */
export function openButtonhole(phone: Phone): App {
  const { c, u, dress, feel } = phone;
  // The cloth is as long as the glass and as broad. The game is played on a hundred units in the middle of it.
  const [long, broad] = [Math.max(phone.w, phone.h), Math.min(phone.w, phone.h)];
  const upright = () => !phone.lies;
  const aside = upright() ? (phone.w - 100 * u) / 2 : 0;
  const cloths = clothsFor(phone);
  let game: Sewing = begin(Math.random);
  let stage: 'ready' | 'on' | 'over' = 'ready';
  /** Where the thread has been: how far it had run, and how high the needle was. */
  let trail: [run: number, y: number][] = [];
  let specks: Speck[] = [];
  let grip: { y: number; goal: number } | null = null;
  let waited = 0;
  const again = () => ({
    x: phone.w / 2 - 26 * u,
    y: phone.h / 2 + 14 * u,
    w: 52 * u,
    h: 18 * u,
  });
  const xOf = (run: number) => long * NEEDLE + (run - game.run) * u;

  const start = () => {
    game = begin(Math.random);
    trail = [];
    specks = [];
    stage = 'on';
  };
  const burst = (y: number, clean: boolean, text?: string) => {
    for (let i = 0; i < (clean ? 9 : 4); i++) {
      const a = Math.random() * 7;
      const v = (18 + Math.random() * 30) * u;
      specks.push({
        x: long * NEEDLE,
        y,
        vx: Math.cos(a) * v - 40 * u,
        vy: Math.sin(a) * v,
        life: 0.55,
      });
    }
    if (text)
      specks.push({
        x: long * NEEDLE + 5 * u,
        y: y - 7 * u,
        vx: -14 * u,
        vy: -12 * u,
        life: 0.9,
        text,
      });
  };
  const finish = () => {
    stage = 'over';
    waited = 0;
    const record = keepBest('buttonhole', game.sewn);
    const report: Report = {
      app: 'game',
      title: `${game.sewn} sewn on${record ? ', your best so far' : ''}`,
      text: `It drew ${Math.round(feel.gameFrames * phone.pace())} pictures a second and answered after ${feel.delay} ms.`,
    };
    sound('error');
    phone.done(report);
  };

  return {
    get load() {
      return stage === 'on' ? 1 : 0.12;
    },
    rest() {
      if (stage === 'on') finish();
    },
    tick(dt) {
      waited += dt;
      for (const s of specks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
      }
      specks = specks.filter((s) => s.life > 0);
      if (stage !== 'on') return stage === 'ready' || specks.length > 0;
      const [next, news] = sew(game, dt, Math.random);
      game = next;
      // A point for each hundredth of thread is as fine as anybody can see.
      if (!trail.length || game.run - trail.at(-1)![0] >= 1) trail.push([game.run, game.y]);
      while (trail.length > 2 && trail[1]![0] < game.run - 130) trail.shift();
      for (const { what, button: b } of news) {
        if (what === 'needle') burst(game.y * u, true, 'A fresh needle');
        else if (what === 'missed') {
          sound('undo');
          burst(b.through * u, false);
        } else {
          sound(what === 'clean' ? 'pick' : 'tick');
          burst(
            b.through * u,
            what === 'clean',
            what === 'clean' ? cleanly(game.clean) : undefined,
          );
        }
      }
      if (game.over) finish();
      return true;
    },
    draw() {
      c.save();
      if (upright()) {
        // What is ahead of the needle is up, and what was down is to the right.
        c.translate(0, phone.h);
        c.rotate(-Math.PI / 2);
      }
      field();
      c.restore();
      for (const s of specks) {
        if (!s.text) continue;
        c.globalAlpha = Math.min(1, s.life * 2.4);
        const [x, y] = upright() ? [s.y + aside, phone.h - s.x] : [s.x, s.y];
        write(c, s.text, x, y, 6 * u, {
          weight: 700,
          colour: '#fffaf0',
          align: upright() ? 'center' : 'left',
        });
      }
      c.globalAlpha = 1;
      score();
      if (stage === 'ready') hint();
      if (stage === 'over') end();
    },
    touch(kind, x, across) {
      if (kind === 'up') {
        grip = null;
        if (stage === 'over' && waited > 0.5 && inside(again(), x, across, 4 * u)) start();
        return;
      }
      const y = upright() ? x : across;
      if (stage === 'over') return;
      if (stage === 'ready' && kind === 'down') start();
      if (kind === 'down' || !grip) grip = { y, goal: game.goal };
      const goal = grip.goal + ((y - grip.y) / u) * REACH;
      game = { ...game, goal: Math.min(94, Math.max(6, goal)) };
      // A finger that has gone past the edge begins again from there.
      if (goal !== game.goal) grip = { y, goal: game.goal };
    },
  };

  /** The cloth with everything on it, as it lies: the needle goes to the right. */
  function field() {
    const cloth = cloths[Math.floor(game.sewn / BOLT) % cloths.length]!;
    const shift = (((game.run * u) % cloth.width) + cloth.width) % cloth.width;
    for (let x = -shift; x < long; x += cloth.width) c.drawImage(cloth, Math.round(x), 0);
    c.translate(0, aside);
    const thread = [...trail, [game.run, game.y] as const].map(
      ([run, y]) => [xOf(run), y * u] as const,
    );
    drawThread(phone, thread);
    for (const b of game.buttons) {
      const x = xOf(b.at);
      if (x < -30 * u || x > long + 30 * u) continue;
      drawButton(phone, b, x, game.time);
      // The ribbon lies over the near half of a button and goes down through the hole.
      if (b.state === 'sewn' || b.state === 'clean') {
        c.save();
        c.beginPath();
        c.rect(x - b.size * u * 1.2, -aside, b.size * u * 1.2, broad);
        c.clip();
        drawThread(phone, thread);
        c.restore();
      }
    }
    if (stage !== 'over')
      drawNeedle(phone, long * NEEDLE, game.y * u, (game.goal - game.y) * 0.012);
    c.fillStyle = '#fffaf0';
    for (const s of specks) {
      if (s.text) continue;
      c.globalAlpha = Math.min(1, s.life * 2.4);
      c.fillRect(s.x, s.y, 1.3 * u, 1.3 * u);
    }
    c.globalAlpha = 1;
  }

  function score() {
    const { w, top } = phone;
    const left = phone.left + 6 * u;
    const right = w - 6 * u;
    write(c, `${game.sewn}`, left, top + 15 * u, 13 * u, { weight: 700, colour: '#fffaf0' });
    const record = best('buttonhole');
    if (record)
      write(c, `best ${record}`, left, top + 22 * u, 5 * u, {
        weight: 600,
        colour: 'rgba(255,250,240,0.75)',
      });
    for (let i = 0; i < NEEDLES; i++) {
      c.globalAlpha = i < game.needles ? 1 : 0.28;
      drawNeedle(phone, right - i * 5 * u, top + 9 * u, Math.PI / 2, 0.5);
    }
    c.globalAlpha = 1;
    const run = game.streak % FRESH;
    if (stage === 'on' && run > 2 && game.needles < NEEDLES)
      write(c, `${FRESH - run} to a fresh needle`, right, top + 24 * u, 4.6 * u, {
        weight: 600,
        colour: 'rgba(255,250,240,0.8)',
        align: 'right',
      });
  }
  function hint() {
    const { w, h } = phone;
    const wave = Math.sin(waited * 2.6);
    const words = { align: 'center' as const, most: w - 8 * u };
    write(c, 'Lead the needle through the holes', w / 2, h - 18 * u, 7 * u, {
      ...words,
      weight: 700,
      colour: '#fffaf0',
    });
    const how = upright() ? 'Slide your thumb to the left and right' : 'Drag up and down, anywhere';
    write(c, how, w / 2, h - 9 * u, 5.2 * u, {
      ...words,
      weight: 600,
      colour: 'rgba(255,250,240,0.8)',
    });
    game = { ...game, goal: 50 + wave * 13, y: 50 + wave * 13 };
  }
  function end() {
    const { w, h } = phone;
    c.fillStyle = 'rgba(12,8,10,0.45)';
    c.fillRect(0, 0, w, h);
    const wide = Math.min(112 * u, w - 10 * u);
    const box = { x: (w - wide) / 2, y: h / 2 - 38 * u, w: wide, h: 76 * u };
    c.fillStyle = dress.dark ? '#1d1a22' : '#fdf8ec';
    if (dress.id === 'margin' || dress.dark) c.fillRect(box.x, box.y, box.w, box.h);
    card(phone, box);
    const lines = { align: 'center' as const, most: box.w - 10 * u };
    write(c, `${game.sewn} sewn on`, w / 2, box.y + 21 * u, 14 * u, {
      ...lines,
      weight: 700,
      colour: dress.ink,
    });
    const record = best('buttonhole');
    const says =
      game.sewn >= record
        ? 'Nobody has sewn more on this phone or any other.'
        : `Your best is ${record}.`;
    write(c, says, w / 2, box.y + 33 * u, 5.6 * u, { ...lines, colour: dress.soft });
    write(
      c,
      REMARKS[Math.min(REMARKS.length - 1, Math.floor(game.sewn / 8))]!,
      w / 2,
      box.y + 42 * u,
      5.6 * u,
      {
        ...lines,
        colour: dress.soft,
      },
    );
    button(phone, again(), 'Once more', true);
  }
}

const cleanly = (n: number) => (n > 1 ? `Clean, ${n} in a row` : 'Clean');
const REMARKS = [
  'The coat stays open.',
  'Enough for a shirt.',
  'Enough for a coat, and a spare.',
  'A tailor has rung to ask about you.',
  'There are no buttons left in town.',
];
