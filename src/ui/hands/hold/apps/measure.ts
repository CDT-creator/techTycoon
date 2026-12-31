import { sound } from '../../../../audio';
import type { PhoneDesign } from '../../../../design/types';
import { factsOf } from '../../../../design/worked';
import { rivalsFor } from '../../../lab/besides';
import { write } from '../dress';
import type { Phone } from '../machine';
import { bar, button, inside, page } from '../page';
import type { App, Report } from '.';

/** One thing that is measured, for this phone and for the two that people would take instead. */
interface Row {
  name: string;
  /** What is being done meanwhile, for whoever watches. */
  does: string;
  value(d: PhoneDesign): number;
  write(value: number): string;
  seconds: number;
}
const count = (n: number) => Math.round(n).toLocaleString('en-GB');
const points = (n: number) => count(n * 100);
const ROWS: readonly Row[] = [
  {
    name: 'One core',
    does: 'Counting stitches',
    value: (d) => factsOf(d).chip.single,
    write: points,
    seconds: 0.9,
  },
  {
    name: 'All cores',
    does: 'Counting them together',
    value: (d) => factsOf(d).chip.multi,
    write: points,
    seconds: 0.9,
  },
  {
    name: 'Pictures',
    does: 'Drawing a waving flag',
    value: (d) => factsOf(d).chip.graphics,
    write: points,
    seconds: 1.2,
  },
  {
    name: 'Half an hour on',
    does: 'Drawing it for half an hour',
    value: (d) => factsOf(d).heat.held * 100,
    write: (n) => `${Math.round(n)}%`,
    seconds: 2.2,
  },
  {
    name: 'Light',
    does: 'Looking into the lamp',
    value: (d) => d.display.brightness,
    write: (n) => `${count(n)}\u00a0nits`,
    seconds: 0.7,
  },
];

/** Selwick's tape measure: five figures, beside the same five of the two rivals on sale. */
export function openMeasure(phone: Phone): App {
  const { c, u, dress, design } = phone;
  const others = rivalsFor(design);
  const phones = [design, ...others.map((r) => r.design)];
  const table = ROWS.map((row) => {
    const values = phones.map(row.value);
    return { row, values, most: Math.max(...values, 1e-6) };
  });
  const all = ROWS.reduce((sum, r) => sum + r.seconds, 0);
  const box = page(phone, 'Measure');
  /** The strip under the chart: the button, or while it runs what is being done. */
  const strip = { x: box.x, y: box.y + box.h - 11 * u, w: 44 * u, h: 11 * u };
  const running = () => gone >= 0 && gone < all;
  /** Seconds since it began. Everything has been measured once it reaches `all`. */
  let gone = -1;

  const finish = () => {
    const pace = table[0]!;
    const best = Math.max(...pace.values.slice(1), 0);
    const share = Math.round((pace.values[0]! / Math.max(best, 1e-6)) * 100);
    const report: Report = {
      app: 'measure',
      title: `${points(pace.values[0]!)} with one core, ${points(table[2]!.values[0]!)} in pictures`,
      text: best
        ? `That is ${share}% of the better rival on sale. After half an hour it keeps ${Math.round(table[3]!.values[0]!)}% of its pace.`
        : `After half an hour it keeps ${Math.round(table[3]!.values[0]!)}% of its pace.`,
    };
    sound('success');
    phone.done(report);
  };

  return {
    get load() {
      return running() ? 1 : 0;
    },
    tick(dt) {
      if (!running()) return false;
      gone += dt;
      if (gone >= all) finish();
      return true;
    },
    draw() {
      page(phone, 'Measure');
      const names = [design.name, ...others.map((r) => r.design.name)];
      const shades = [
        dress.dye(0),
        dress.dark ? '#cfcbd6' : dress.tone(0.5, 0.35),
        dress.dark ? '#87828f' : dress.tone(0.7, 0.3),
      ];
      const label = Math.min(box.w * 0.3, 52 * u);
      // Whose bar is whose, above the bars.
      const each = (box.w - label) / names.length;
      names.forEach((name, i) => {
        const x = box.x + label + i * each;
        c.fillStyle = shades[i]!;
        c.fillRect(x, box.y - 0.4 * u, 3.4 * u, 3.4 * u);
        write(c, name, x + 5 * u, box.y + 3 * u, 4.7 * u, {
          weight: i ? 500 : 700,
          colour: i ? dress.soft : dress.ink,
          most: each - 7 * u,
        });
      });
      const top = box.y + 7 * u;
      const step = (strip.y - u - top) / ROWS.length;
      let from = 0;
      table.forEach(({ row, values, most }, i) => {
        const y = top + i * step;
        const share = gone < 0 ? 0 : Math.min(1, Math.max(0, (gone - from) / row.seconds));
        from += row.seconds;
        write(c, row.name, box.x, y + 4.6 * u, 5.4 * u, {
          weight: 650,
          colour: dress.ink,
          most: label - 3 * u,
        });
        if (share > 0 && share < 1)
          write(c, `${row.does} \u2026`, strip.x, strip.y + 7.6 * u, 5.4 * u, {
            colour: dress.ink,
          });
        const wide = box.w - label - 26 * u;
        const tall = Math.min(3.4 * u, (step - 1.9 * u) / values.length);
        values.forEach((value, j) => {
          const seen = j ? 1 : share;
          const at = { x: box.x + label, y: y + j * (tall + 0.6 * u), w: wide, h: tall };
          bar(phone, at, (value / most) * seen, shades[j]);
          if (j || share > 0)
            write(
              c,
              row.write(value * seen),
              at.x + wide + 3 * u,
              at.y + tall * 0.94,
              tall + 0.6 * u,
              {
                weight: j ? 500 : 700,
                colour: j ? dress.soft : dress.ink,
              },
            );
        });
      });
      if (!running()) button(phone, strip, gone < 0 ? 'Measure it' : 'Once more', gone < 0);
    },
    touch(kind, x, y) {
      // The first time any place will do. Later a finger may only be pointing at a bar.
      if (kind !== 'down' || running() || (gone >= all && !inside(strip, x, y, 2 * u))) return;
      sound('tap');
      gone = 0;
    },
  };
}
