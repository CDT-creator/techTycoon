import { type Face, type Front, ribbon, say, status, TIME, veil } from './face';

const PLANS = [
  [12.5, 'Lunch with Priya'],
  [15, 'Dentist'],
  [17.5, 'Film, bring the tickets'],
] as const;
const NOW = 10.4;
const LAST = 22;

const endOf = ({ h, u }: Pick<Face, 'h' | 'u'>) => Math.min(h * 0.32, u * 56);
/** Where an hour stands on the thread. */
const placeOf = (hour: number, on: Pick<Face, 'h' | 'u'>) =>
  endOf(on) + ((on.h * 0.93 - endOf(on)) * (hour - NOW)) / (LAST - NOW);

/** 2015: the ribbon is a thread down the margin, and the hours of the day stand beside it. */
export const margin: Front = {
  low: (on) => placeOf(PLANS.at(-1)![0], on) + on.u * 4,
  hangs: (on) => ({ middle: on.eyelet ?? on.u * 17, wide: on.u * 4.6, end: endOf(on) }),
  paint,
};
function paint(f: Face) {
  const { c, h, u, dye, day, ink } = f;
  veil(f, h, 0.85);
  status(f, u * 3.8, ink(0.95));
  const { middle, wide, end } = margin.hangs(f);
  const at = (hour: number) => placeOf(hour, f);
  c.fillStyle = ink(0.5);
  c.fillRect(middle - u * 0.25, end, u * 0.5, at(LAST) - end);
  for (let hour = 11; hour <= LAST; hour++) {
    c.fillStyle = ink(0.5);
    c.fillRect(middle, at(hour) - u * 0.25, u * 2.4, u * 0.5);
    const quiet = { colour: ink(0.75), align: 'right' } as const;
    say(f, `${hour}`, middle - u * 3, at(hour) + u * 1.4, u * 4, quiet);
  }
  ribbon(f, middle, wide, end, u * 1.8);
  c.fillStyle = dye(0);
  c.fill();
  const left = middle + u * 7;
  say(f, TIME, left - u, end, u * 27);
  say(f, day, left, end + u * 8, u * 5.2);
  for (const [hour, what] of PLANS) {
    c.fillStyle = dye(0);
    c.beginPath();
    c.arc(middle, at(hour), u * 1.8, 0, 7);
    c.fill();
    say(f, what, left, at(hour) + u * 1.7, u * 4.9);
  }
}
