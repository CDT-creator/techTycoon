import { type Face, type Front, ribbon, say, status, TIME, veil } from './face';

const endOf = ({ h, u }: Pick<Face, 'h' | 'u'>) => Math.min(h * 0.42, u * 72);

/** 2012: shine and shadow have gone. One broad band of flat colour, with the date printed on it. */
export const tape: Front = {
  low: endOf,
  hangs: (on) => ({ middle: on.u * 20, wide: on.u * 27, end: endOf(on) }),
  paint,
};
function paint(f: Face) {
  const { c, h, u, dye, onDye, day, ink } = f;
  veil(f, h * 0.7);
  status(f, u * 4, ink(0.95), true);
  const { middle, wide, end } = tape.hangs(f);
  ribbon(f, middle, wide, end, u * 6);
  c.fillStyle = dye(0);
  c.fill();
  const [weekday = '', date = '', month = ''] = day.split(' ');
  const printed = { colour: onDye, align: 'center' } as const;
  say(f, weekday.slice(0, 3), middle, end - u * 38, u * 8, { ...printed, weight: 600 });
  say(f, date, middle, end - u * 18.5, u * 23, { ...printed, weight: 700 });
  say(f, month, middle, end - u * 10, u * 6.6, { ...printed, weight: 600 });
  const left = middle + wide / 2 + u * 5;
  say(f, TIME, left, end - u * 18.5, u * 29, { weight: 700, narrow: true });
  c.fillStyle = ink();
  c.fillRect(left + u * 0.6, end - u * 12.7, u * 2.2, u * 2.2);
  say(f, '12:30  Lunch with Priya', left + u * 5, end - u * 10, u * 4.7, { weight: 600 });
}
