import { type Face, type Front, lifted, ribbon, say, status, TIME, tug, veil } from './face';

const clockOf = ({ h, u }: Pick<Face, 'h' | 'u'>) => Math.min(h * 0.27, u * 58);

/** 2019: sheets of soft colour that lie on each other. What arrives is tucked under the ribbon. */
/** The slips hide what is behind them, so only the words above them count. */
export const slips: Front = {
  low: (on) => clockOf(on) + on.u * 9,
  hangs: (on) => ({
    middle: on.eyelet ?? on.u * 14,
    wide: on.u * 11,
    end: slipsOn(on).second + on.u * 20,
  }),
  paint,
};
/** Where the two slips of paper begin. */
function slipsOn(on: Pick<Face, 'h' | 'u'>) {
  const first = clockOf(on) + on.u * 17;
  return { first, second: first + on.u * 22 };
}
function paint(f: Face) {
  const { c, w, h, u, dye, day, ink, tone } = f;
  veil(f, h * 0.6);
  status(f, u * 3.8, ink(0.95));
  const { middle, wide, end } = slips.hangs(f);
  const left = middle + wide / 2 + u * 5.5;
  const clock = clockOf(f);
  say(f, TIME, left - u, clock, u * 27, { weight: 600 });
  say(f, day, left, clock + u * 8, u * 5.2, { weight: 600 });

  const slip = (y: number, across: number, tall: number, colour: string) =>
    lifted(f, u * 3.6, u * 1.2, 0.28, () => {
      c.fillStyle = colour;
      c.beginPath();
      c.roundRect(u * 5, y, across, tall, u * 2.6);
      c.fill();
    });
  const { first, second } = slipsOn(f);
  slip(first, w - u * 10, u * 19, tone(0.95, 0.35, 8));
  slip(second, w - u * 24, u * 12.5, tone(0.86, 0.55, 4));
  const colour = tone(0.27, 0.6);
  say(f, 'Priya', left, first + u * 7.8, u * 4.8, { weight: 700, colour });
  say(f, 'Got the table by the window', left, first + u * 14.2, u * 4.5, { colour });
  say(f, '12:30  Lunch', left, second + u * 7.8, u * 4.6, { weight: 600, colour });

  const hang = () => ribbon(f, middle, wide, end);
  lifted(f, u * 2.4, u * 0.8, 0.35, () => {
    hang();
    c.fillStyle = dye(0);
    c.fill();
  });
  c.save();
  hang();
  c.clip();
  c.fillStyle = dye(0.07);
  c.fillRect(middle - wide / 2, 0, wide * 0.22, h);
  c.restore();
  tug(f, middle, end - wide * 0.72, wide * 0.17);
}
