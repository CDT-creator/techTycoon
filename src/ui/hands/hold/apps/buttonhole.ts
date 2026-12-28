import { sound } from '../../../../audio';
import { best, keepBest } from '../best';
import { write } from '../dress';
import type { Phone } from '../machine';
import { button, card, inside } from '../page';
import type { App, Report } from '.';
import { BOLT, begin, FRESH, NEEDLES, sew, type Sewing } from './sewing';
import { clothsFor, drawButton, drawNeedle, drawThread } from './sewingPictures';

/** Where the needle stands across the screen. */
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
 * One thread and too many buttons. A finger leads the needle, the cloth runs by, and the ribbon follows.
 * It shows how evenly a phone draws, how late it answers, and how warm it gets.
 */
export function openButtonhole(phone: Phone): App {
  const { c, w, h, u, dress, feel } = phone;
  const cloths = clothsFor(phone);
  let game: Sewing = begin(Math.random);
  let stage: 'ready' | 'on' | 'over' = 'ready';
  /** Where the thread has been: how far it had run, and how high the needle was. */
  let trail: [run: number, y: number][] = [];
  let specks: Speck[] = [];
  let grip: { y: number; goal: number } | null = null;
  let waited = 0;
  const again = { x: w / 2 - 26 * u, y: 64 * u, w: 52 * u, h: 18 * u };
  const xOf = (run: number) => w * NEEDLE + (run - game.run) * u;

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
        x: w * NEEDLE,
        y,
        vx: Math.cos(a) * v - 40 * u,
        vy: Math.sin(a) * v,
        life: 0.55,
      });
    }
    if (text)
      specks.push({
        x: w * NEEDLE + 5 * u,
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
      const cloth = cloths[Math.floor(game.sewn / BOLT) % cloths.length]!;
      const shift = (((game.run * u) % cloth.width) + cloth.width) % cloth.width;
      for (let x = -shift; x < w; x += cloth.width) c.drawImage(cloth, Math.round(x), 0);
      const thread = [...trail, [game.run, game.y] as const].map(
        ([run, y]) => [xOf(run), y * u] as const,
      );
      drawThread(phone, thread);
      for (const b of game.buttons) {
        const x = xOf(b.at);
        if (x < -30 * u || x > w + 30 * u) continue;
        drawButton(phone, b, x, game.time);
        // The ribbon lies over the near half of a button and goes down through the hole.
        if (b.state === 'sewn' || b.state === 'clean') {
          c.save();
          c.beginPath();
          c.rect(x - b.size * u * 1.2, 0, b.size * u * 1.2, h);
          c.clip();
          drawThread(phone, thread);
          c.restore();
        }
      }
      if (stage !== 'over') drawNeedle(phone, w * NEEDLE, game.y * u, (game.goal - game.y) * 0.012);
      for (const s of specks) {
        c.globalAlpha = Math.min(1, s.life * 2.4);
        if (s.text) write(c, s.text, s.x, s.y, 6 * u, { weight: 700, colour: '#fffaf0' });
        else {
          c.fillStyle = '#fffaf0';
          c.fillRect(s.x, s.y, 1.3 * u, 1.3 * u);
        }
      }
      c.globalAlpha = 1;
      score();
      if (stage === 'ready') hint();
      if (stage === 'over') end();
    },
    touch(kind, x, y) {
      if (kind === 'up') {
        grip = null;
        if (stage === 'over' && waited > 0.5 && inside(again, x, y, 4 * u)) start();
        return;
      }
      if (stage === 'over') return;
      if (stage === 'ready' && kind === 'down') start();
      if (kind === 'down' || !grip) grip = { y, goal: game.goal };
      const goal = grip.goal + ((y - grip.y) / u) * REACH;
      game = { ...game, goal: Math.min(94, Math.max(6, goal)) };
      // A finger that has gone past the edge begins again from there.
      if (goal !== game.goal) grip = { y, goal: game.goal };
    },
  };

  function score() {
    const left = Math.max(phone.hole, 0) + 5 * u;
    write(c, `${game.sewn}`, left, 15 * u, 13 * u, { weight: 700, colour: '#fffaf0' });
    const top = best('buttonhole');
    if (top)
      write(c, `best ${top}`, left, 22 * u, 5 * u, {
        weight: 600,
        colour: 'rgba(255,250,240,0.75)',
      });
    for (let i = 0; i < NEEDLES; i++) {
      c.globalAlpha = i < game.needles ? 1 : 0.28;
      drawNeedle(phone, w - (6 + i * 5) * u, 9 * u, Math.PI / 2, 0.5);
    }
    c.globalAlpha = 1;
    const run = game.streak % FRESH;
    if (stage === 'on' && run > 2 && game.needles < NEEDLES)
      write(c, `${FRESH - run} to a fresh needle`, w - 5 * u, 23 * u, 4.6 * u, {
        weight: 600,
        colour: 'rgba(255,250,240,0.8)',
        align: 'right',
      });
  }
  function hint() {
    const wave = Math.sin(waited * 2.6);
    write(c, 'Lead the needle through the holes', w / 2, 82 * u, 7 * u, {
      weight: 700,
      colour: '#fffaf0',
      align: 'center',
    });
    write(c, 'Drag up and down, anywhere', w / 2, 91 * u, 5.2 * u, {
      weight: 600,
      colour: 'rgba(255,250,240,0.8)',
      align: 'center',
    });
    game = { ...game, goal: 50 + wave * 13, y: 50 + wave * 13 };
  }
  function end() {
    c.fillStyle = 'rgba(12,8,10,0.45)';
    c.fillRect(0, 0, w, h);
    const box = { x: w / 2 - 56 * u, y: 12 * u, w: 112 * u, h: 76 * u };
    c.fillStyle = dress.dark ? '#1d1a22' : '#fdf8ec';
    if (dress.id === 'margin' || dress.dark) c.fillRect(box.x, box.y, box.w, box.h);
    card(phone, box);
    const lines = { align: 'center' as const, most: box.w - 10 * u };
    write(c, `${game.sewn} sewn on`, w / 2, 33 * u, 14 * u, {
      ...lines,
      weight: 700,
      colour: dress.ink,
    });
    const top = best('buttonhole');
    const says =
      game.sewn >= top
        ? 'Nobody has sewn more on this phone or any other.'
        : `Your best is ${top}.`;
    write(c, says, w / 2, 45 * u, 5.6 * u, { ...lines, colour: dress.soft });
    write(
      c,
      REMARKS[Math.min(REMARKS.length - 1, Math.floor(game.sewn / 8))]!,
      w / 2,
      54 * u,
      5.6 * u,
      {
        ...lines,
        colour: dress.soft,
      },
    );
    button(phone, again, 'Once more', true);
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
