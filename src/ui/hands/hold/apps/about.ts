import { gigabytes } from '../../../../design/engineering';
import { lookIn, versionOf } from '../../../../design/selwick';
import { factsOf, figuresOf } from '../../../../design/worked';
import { useGame } from '../../../../state/store';
import { write } from '../dress';
import type { Phone } from '../machine';
import { page } from '../page';
import type { App } from '.';

/** Seconds in which one has seen that everything is in its place. */
const READ = 3.5;
const count = (n: number) => Math.round(n).toLocaleString('en-GB');

/** What the phone knows of itself, one line after another. */
function linesOf({ design, feel }: Phone): [what: string, is: string][] {
  const f = factsOf(design);
  const { weight } = figuresOf(design);
  const { inside, display, body } = design;
  const rating = { none: 'Keep it dry', splash: 'Splashes', ip67: 'IP67', ip68: 'IP68' }[
    inside.water
  ];
  return [
    ['Made by', useGame.getState().company?.name ?? 'Nobody yet'],
    ['System', `Selwick ${versionOf(design)}, “${lookIn(design).name}”`],
    ['Chip', f.chip.name],
    ['Memory', gigabytes(inside.ram)],
    ['Storage', gigabytes(inside.storage)],
    ['Screen', `${f.screen.diagonal.toFixed(1)}-inch ${f.panel.name}`],
    [
      'Dots',
      `${count(feel.along)} by ${count(feel.across)}, ${Math.round(f.screen.ppi)} to the inch`,
    ],
    ['Light', `${count(display.brightness)}\u00a0nits`],
    ['Draws', `${feel.frames} pictures a second`],
    ['Answers', `after ${feel.delay} ms`],
    ['Keeps open', feel.keeps === 1 ? 'one thing at a time' : `${feel.keeps} things`],
    ['Battery', `${count(inside.battery)}\u00a0mAh`],
    ['Network', f.modem.name],
    ['Water', rating],
    ['Weight', `${count(weight)}\u00a0g`],
    ['Size', `${body.height} x ${body.width} x ${body.thickness}\u00a0mm`],
    ['Owner', 'You, for now'],
  ];
}

/** Its papers: a long list to push up and down, which is where one feels how a phone scrolls. */
export function openAbout(phone: Phone): App {
  const { c, u, dress } = phone;
  const lines = linesOf(phone);
  const step = 12.5 * u;
  let [down, speed] = [0, 0];
  let grip: { y: number; down: number } | null = null;
  let past: { y: number; at: number } | null = null;
  let clock = 0;
  let room = 0;
  let read = false;
  const most = () => Math.max(0, lines.length * step - room);

  return {
    tick(dt) {
      clock += dt;
      if (!read && clock > READ) {
        read = true;
        phone.done({
          app: 'about',
          title: `Selwick ${versionOf(phone.design)} is at home here`,
          text: 'The ribbon came down, the pages turned, and it knows who made it.',
        });
      }
      if (grip) return true;
      down += speed * dt;
      speed *= Math.exp(-dt * 2.6);
      // Past either end it comes back, like a page that is let go.
      const over = down < 0 ? down : down > most() ? down - most() : 0;
      if (over) {
        speed *= Math.exp(-dt * 12);
        down -= over * (1 - Math.exp(-dt * 11));
      }
      return !read || Math.abs(speed) > 1 || Math.abs(over) > 0.5;
    },
    draw() {
      const box = page(phone, 'This phone');
      room = box.h;
      c.save();
      c.beginPath();
      c.rect(box.x, box.y, box.w, box.h);
      c.clip();
      lines.forEach(([what, is], i) => {
        const y = box.y + i * step - down;
        if (y < box.y - step || y > box.y + box.h) return;
        write(c, what, box.x + u, y + 8 * u, 5.5 * u, { colour: dress.soft });
        write(c, is, box.x + box.w - 3 * u, y + 8 * u, 5.8 * u, {
          weight: 650,
          colour: dress.ink,
          align: 'right',
          most: box.w - 48 * u,
        });
        c.fillStyle = dress.line;
        c.fillRect(box.x, y + step - 0.4 * u, box.w, Math.max(1, 0.35 * u));
      });
      const share = box.h / (lines.length * step);
      c.fillStyle = dress.dye(0);
      c.fillRect(
        box.x + box.w - u,
        box.y + (down / (lines.length * step)) * box.h,
        u,
        box.h * share,
      );
      c.restore();
    },
    touch(kind, _x, y) {
      if (kind === 'down') {
        grip = { y, down };
        past = { y, at: clock };
        speed = 0;
      } else if (kind === 'move' && grip) {
        down = grip.down + grip.y - y;
        if (past && clock - past.at > 0.03) {
          speed = (past.y - y) / (clock - past.at);
          past = { y, at: clock };
        }
      } else grip = null;
    },
  };
}
