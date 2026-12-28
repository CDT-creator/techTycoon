import { sound } from '../../../../audio';
import { drinkersOf, flatAt } from '../../../../design/engineering';
import { factsOf } from '../../../../design/worked';
import { button, inside, page } from '../page';
import { type Rect, write } from '../dress';
import type { Phone } from '../machine';
import type { App, Report } from '.';

/** What somebody does with a phone between seven and eleven, and from which hour on. */
const HOURS: readonly [from: number, what: string][] = [
  [7, 'The alarm, and who has written'],
  [8, 'Maps, to a place you know'],
  [9, 'Work, and a few messages'],
  [11, 'A long call about nothing'],
  [12.5, 'Lunch with Priya, and pictures of it'],
  [14, 'Work, less of it'],
  [15, 'A waiting room, and a game'],
  [16, 'The dentist cannot hear the phone'],
  [17.5, 'Tickets, and where the cinema was'],
  [18.5, 'A film. The phone rests'],
  [21, 'What others thought of the film'],
  [22, 'A song, and the alarm for tomorrow'],
];
const [MORNING, EVENING] = [7, 23];
/** Share of a day's use that is lost in a night, as `flatAt` counts it. */
const NIGHT = 0.08;
/** Hours of the day that go by in a second. The second day goes by faster. */
const PACE = 1.15;

const clock = (hour: number) =>
  `${Math.floor(hour)}:${String(Math.floor((hour % 1) * 12) * 5).padStart(2, '0')}`;

/** A whole day, and as much of the next as the battery lasts, in less than a minute. */
export function openDay(phone: Phone): App {
  const { c, w, u, dress, design } = phone;
  const facts = factsOf(design);
  const shares = new Map(drinkersOf(facts).map((d) => [d.id, d.share]));
  let [day, hour, level] = [0, MORNING, 1];
  let stage: 'ready' | 'on' | 'empty' = 'ready';
  let held = false;
  let boxes: { dim: Rect; quiet: Rect } | null = null;
  const saving = { dim: false, quiet: false };

  /** Days it lasts, with whatever has been switched off. */
  const days = () => {
    const less =
      (saving.dim ? 0.4 * shares.get('screen')! : 0) +
      (saving.quiet ? 0.9 * shares.get('radio')! : 0);
    return facts.days / (1 - less);
  };
  const finish = () => {
    stage = 'empty';
    level = 0;
    const saved = saving.dim || saving.quiet;
    const end = saved ? `${clock(hour)} on day ${day + 1}` : flatAt(facts.days).text;
    const report: Report = {
      app: 'day',
      title: `Empty at ${end}`,
      text: saved
        ? `With less light or no radio it lasted ${days().toFixed(1)} days, against ${facts.days.toFixed(1)}.`
        : `${facts.hours.toFixed(1)} hours of use. ${facts.days >= 1 ? 'It goes to bed before you do, or after.' : 'It goes to bed before you do.'}`,
    };
    sound('error');
    phone.done(report);
  };

  return {
    get load() {
      return stage === 'on' && hour >= 15 && hour < 16 ? 0.5 : 0;
    },
    tick(dt) {
      if (stage !== 'on') return false;
      const step = dt * PACE * (day ? 2 : 1) * (held ? 4 : 1);
      hour += step;
      level -= step / (EVENING - MORNING) / days();
      if (hour >= EVENING && level > 0) {
        day += 1;
        hour = MORNING;
        level -= NIGHT / days();
      }
      if (level <= 0) finish();
      return true;
    },
    draw() {
      if (stage === 'empty') return empty();
      const box = page(phone, 'A day');
      const wide = box.w - 34 * u;
      sky({ x: box.x, y: box.y, w: wide, h: 26 * u });
      const [, what] = HOURS.findLast(([from]) => from <= hour) ?? HOURS[0]!;
      write(c, clock(hour), box.x, box.y + 43 * u, 17 * u, {
        weight: dress.bold,
        colour: dress.ink,
        narrow: dress.narrow,
      });
      if (day)
        write(c, `Day ${day + 1}`, box.x + 50 * u, box.y + 43 * u, 6 * u, {
          weight: 600,
          colour: dress.soft,
        });
      write(
        c,
        stage === 'on' ? what : 'Unplugged at seven. How far does it get?',
        box.x,
        box.y + 53 * u,
        5.6 * u,
        {
          weight: 600,
          colour: dress.ink,
          most: wide,
        },
      );
      battery({ x: box.x + box.w - 25 * u, y: box.y + 3 * u, w: 22 * u, h: box.h - 14 * u });
      const [half, y] = [(wide - 4 * u) / 2, box.y + box.h - 12 * u];
      boxes = {
        dim: { x: box.x, y, w: half, h: 12 * u },
        quiet: { x: box.x + half + 4 * u, y, w: half, h: 12 * u },
      };
      if (stage === 'ready') return button(phone, { ...boxes.dim, w: wide }, 'Unplug it', true);
      button(phone, boxes.dim, saving.dim ? 'Dimmed' : 'Dim the screen', saving.dim);
      button(phone, boxes.quiet, saving.quiet ? 'No radio' : 'Radio off', saving.quiet);
    },
    touch(kind, x, y) {
      if (kind === 'up') held = false;
      if (kind !== 'down') return;
      if (stage !== 'on') {
        [day, hour, level] = [0, MORNING, 1];
        stage = 'on';
        return sound('tap');
      }
      const on = boxes && (['dim', 'quiet'] as const).find((id) => inside(boxes![id], x, y));
      if (!on) held = true;
      else {
        saving[on] = !saving[on];
        sound('tick');
      }
    },
  };

  /** The sun goes over, and then the moon. */
  function sky(box: Rect) {
    const light = Math.max(0, Math.sin(((hour - 5.5) / 15) * Math.PI));
    const low = Math.max(0, 1 - Math.abs(light - 0.25) * 4);
    const g = c.createLinearGradient(0, box.y, 0, box.y + box.h);
    const mix = (a: number[], b: number[], t: number) =>
      `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join()})`;
    g.addColorStop(0, mix([18, 22, 48], [70, 146, 204], light));
    g.addColorStop(1, mix(mixed([40, 40, 74], [232, 140, 84], low), [196, 226, 232], light));
    c.save();
    c.beginPath();
    c.rect(box.x, box.y, box.w, box.h);
    c.clip();
    c.fillStyle = g;
    c.fillRect(box.x, box.y, box.w, box.h);
    const part = (hour - MORNING + 1) / (EVENING - MORNING + 2);
    const night = hour > 20;
    const [x, y] = [box.x + box.w * part, box.y + box.h * (0.86 - 0.66 * Math.sin(part * Math.PI))];
    c.fillStyle = night ? '#e8ecf4' : '#fff3c4';
    c.beginPath();
    c.arc(x, night ? box.y + box.h * 0.34 : y, 3.6 * u, 0, 7);
    c.fill();
    // Roofs, with more and more windows lit.
    for (let i = 0; i < 14; i++) {
      const tall = (4 + ((i * 7) % 5) * 1.5) * u;
      const at = box.x + (i * box.w) / 14;
      c.fillStyle = light > 0.4 ? 'rgba(34,54,70,0.78)' : 'rgba(10,12,24,0.92)';
      c.fillRect(at, box.y + box.h - tall, box.w / 14 + 1, tall);
      if (light < 0.45 && (i * 5) % 14 < (0.5 - light) * 26) {
        c.fillStyle = '#ffd37a';
        c.fillRect(at + 2.4 * u, box.y + box.h - tall + 1.6 * u, 1.7 * u, 1.7 * u);
      }
    }
    c.restore();
  }
  function battery(box: Rect) {
    const low = level < 0.15;
    c.fillStyle = dress.line;
    c.fillRect(box.x + box.w * 0.32, box.y - 2.4 * u, box.w * 0.36, 2.4 * u);
    c.fillRect(box.x, box.y, box.w, box.h);
    c.fillStyle = low ? '#e0432f' : dress.dye(0);
    const edge = 1.3 * u;
    const tall = (box.h - 2 * edge) * Math.max(0, level);
    c.fillRect(box.x + edge, box.y + box.h - edge - tall, box.w - 2 * edge, tall);
    write(c, `${Math.ceil(level * 100)}%`, box.x + box.w / 2, box.y + box.h + 9 * u, 7 * u, {
      weight: 700,
      colour: low ? '#e0432f' : dress.ink,
      align: 'center',
    });
  }
  /** It is off. Only the frame round it can still say why. */
  function empty() {
    const { h } = phone;
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#5a5a60';
    c.lineWidth = 1.4 * u;
    c.strokeRect(w / 2 - 14 * u, 36 * u, 26 * u, 14 * u);
    c.fillStyle = '#5a5a60';
    c.fillRect(w / 2 + 12.8 * u, 40 * u, 2.6 * u, 6 * u);
    c.fillStyle = '#e0432f';
    c.fillRect(w / 2 - 12 * u, 38 * u, 2.6 * u, 10 * u);
    write(c, 'Tap to charge it', w / 2, 64 * u, 5.4 * u, { colour: '#77777e', align: 'center' });
  }
}
const mixed = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t);
