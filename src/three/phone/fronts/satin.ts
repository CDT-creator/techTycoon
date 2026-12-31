import { type Face, type Front, lifted, ribbon, say, status, TIME, tug, veil } from './face';

const PLANS = [
  ['12', '30', 'Lunch with Priya'],
  ['15', '00', 'Dentist'],
  ['17', '30', 'Film, bring the tickets'],
] as const;
const PENCIL = '#4b4234';
const PEN = '#2f4f9a';

const endOf = ({ h, u }: Pick<Face, 'h' | 'u'>) => Math.min(h * 0.4, u * 62);

/** 2010: enough lines for shine and shadow. Satin over the picture, and a page of a diary below it. */
export const satin: Front = {
  low: (on) => endOf(on) + on.u * 8,
  hangs: (on) => ({ middle: on.eyelet ?? on.u * 14.5, wide: on.u * 14, end: endOf(on) }),
  paint,
};
function paint(f: Face) {
  const { c, h, u, dye, day, ink, bright } = f;
  veil(f, h * 0.62);
  status(f, u * 4.2, ink(0.95), true);
  page(f);

  const { middle, wide, end } = satin.hangs(f);
  const across = c.createLinearGradient(middle - wide / 2, 0, middle + wide / 2, 0);
  for (const [at, light, strength] of [
    [0, -0.18, 1],
    [0.2, -0.02, 1.05],
    [0.36, 0.16, 0.8],
    [0.5, 0.03, 1.05],
    [0.82, -0.05, 1.05],
    [1, -0.2, 1],
  ] as const)
    across.addColorStop(at, dye(light, strength));
  lifted(f, u * 3, u * 1.2, 0.5, () => {
    ribbon(f, middle, wide, end);
    c.fillStyle = across;
    c.fill();
  });
  c.save();
  ribbon(f, middle, wide, end);
  c.clip();
  // The light runs over soft waves in the satin.
  const along = c.createLinearGradient(0, 0, 0, end);
  for (let i = 0; i <= 12; i++) {
    const wave = Math.sin(i * 1.15 + 0.6);
    along.addColorStop(i / 12, dye(wave > 0 ? 0.3 : -0.35, 0.8, 0, 0.26 * Math.abs(wave)));
  }
  c.fillStyle = along;
  c.fillRect(middle - wide, 0, wide * 2, end);
  c.strokeStyle = dye(0.24, 0.6, 0, 0.75);
  c.lineWidth = u * 0.45;
  c.setLineDash([u * 1.6, u * 1.1]);
  for (const side of [-0.4, 0.4]) {
    c.beginPath();
    c.moveTo(middle + side * wide, 0);
    c.lineTo(middle + side * wide, end);
    c.stroke();
  }
  c.restore();
  tug(f, middle, end - wide * 0.68, wide * 0.16);

  const left = middle + wide / 2 + u * 5;
  lifted(f, u * 1.6, u * 0.7, bright ? 0 : 0.55, () => {
    say(f, TIME, left - u, end - u * 3, u * 28, { weight: 600 });
    say(f, day, left, end + u * 6.4, u * 5.8, { weight: 600 });
  });
}

/** What is still to come today, on ruled paper with a second sheet under it. */
function page(f: Face) {
  const { c, w, h, u, dye } = f;
  const tall = Math.min(h * 0.3, u * 46);
  const top = h - tall;
  lifted(f, u * 4, 0, 0.5, () => {
    c.fillStyle = '#d3c7ab';
    c.fillRect(-u, top - u * 1.4, w + u * 2, tall + u * 3);
  });
  const paper = c.createLinearGradient(0, top, 0, h);
  paper.addColorStop(0, '#fdf8ea');
  paper.addColorStop(1, '#efe5cd');
  c.fillStyle = paper;
  c.fillRect(0, top, w, tall);
  const line = Math.max(1, u * 0.3);
  const step = tall / 3.35;
  PLANS.forEach(([hour, minute, what], i) => {
    const y = top + step * (i + 0.92);
    say(f, hour, u * 14, y - step * 0.2, u * 6, { weight: 700, colour: PENCIL, align: 'right' });
    say(f, minute, u * 14.6, y - step * 0.32, u * 3.4, { weight: 600, colour: PENCIL });
    say(f, what, u * 26, y - step * 0.2, u * 5.6, { colour: PEN });
    c.fillStyle = '#b9c6d6';
    c.fillRect(0, y, w, line);
  });
  c.fillStyle = dye(0.05, 0.9);
  c.fillRect(u * 21.5, top, line, tall);
}
