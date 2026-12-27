import type { Glass } from '../../../design/catalog/types';
import type { Pen } from './brushes';
import { dice } from './painted';

type Point = [x: number, y: number];

/** Tougher glass than this comes through an ordinary fall whole. */
const HOLDS = 0.86;
export const damageOf = (glass: Glass) => Math.max(0, HOLDS - glass.toughness);

function line(c: Pen, points: Point[], width: number, colour: string) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
}

/** Twelve months of keys: many short lines, most of them where the thumb and the pocket rub. */
function scratches(c: Pen, w: number, h: number, scratch: number) {
  const roll = dice(41);
  const count = Math.round((1 - scratch) ** 1.5 * 170);
  for (let i = 0; i < count; i++) {
    const [x, y] = [roll() * w, h * (0.08 + 0.9 * roll() ** 0.8)];
    const turn = (roll() - 0.35) * 2.6;
    const long = w * (0.03 + 0.3 * roll() ** 3);
    const bend = (roll() - 0.5) * 0.3;
    const end: Point = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
    c.strokeStyle = `rgba(255,255,255,${(0.16 + roll() * 0.42).toFixed(2)})`;
    c.lineWidth = w * (0.0015 + roll() ** 4 * 0.005);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      (x + end[0]) / 2 - Math.sin(turn) * long * bend,
      (y + end[1]) / 2 + Math.cos(turn) * long * bend,
      ...end,
    );
    c.stroke();
  }
}

/** One fall on a corner: long cracks run out from it and shorter ones join them up. */
function cracks(c: Pen, w: number, h: number, damage: number) {
  const roll = dice(17);
  const from: Point = [w * 0.93, h * 0.045];
  const count = 4 + Math.round(damage * 13);
  const reach = h * (0.12 + damage * 1.15);
  const rays = Array.from({ length: count }, (_, i) => {
    const way = Math.PI * (0.5 + 0.56 * ((i + 0.3 + roll() * 0.4) / count));
    const points: Point[] = [from];
    const far = reach * (0.45 + 0.55 * roll());
    let [x, y] = from;
    let turn = way;
    for (let gone = 0; gone < far;) {
      const step = w * (0.05 + roll() * 0.1);
      turn += (way - turn) * 0.5 + (roll() - 0.5) * 0.5;
      x += Math.cos(turn) * step;
      y += Math.sin(turn) * step;
      gone += step;
      points.push([x, y]);
    }
    return points;
  });
  const webs: Point[][] = [];
  for (let i = 1; i < rays.length; i++)
    for (let k = 1; k < Math.min(rays[i - 1]!.length, rays[i]!.length); k++)
      if (roll() < 0.75 - k * 0.09) webs.push([rays[i - 1]![k]!, rays[i]![k]!]);
  for (const path of [...rays, ...webs]) {
    // A dark side and a bright one, because the glass now stands at an angle.
    line(
      c,
      path.map(([x, y]): Point => [x + w * 0.004, y + w * 0.004]),
      w * 0.007,
      'rgba(0,0,0,0.5)',
    );
    line(c, path, w * (webs.includes(path) ? 0.003 : 0.0048), 'rgba(255,255,255,0.86)');
  }
  const [x, y] = from;
  for (let i = 0; i < 26; i++) {
    const [a, d] = [roll() * 6.3, roll() * w * (0.03 + damage * 0.09)];
    c.fillStyle = `rgba(255,255,255,${(0.3 + roll() * 0.5).toFixed(2)})`;
    c.beginPath();
    c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, w * (0.003 + roll() * 0.012), 0, 7);
    c.fill();
  }
}

/** A year of keys in the same pocket and one fall, drawn over whatever the screen shows. */
export function paintWear(c: Pen, w: number, h: number, glass: Glass) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  scratches(c, w, h, glass.scratch);
  const damage = damageOf(glass);
  if (damage > 0) cracks(c, w, h, damage);
  c.restore();
}
