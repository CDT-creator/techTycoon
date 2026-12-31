import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { priceOf } from '../level';
import type { Cents, Job, Place } from '../types';
import { type Asked, foundIn, type TroubleId, troubleOf } from './troubles';
import type { Way } from './waysOut';

/**
 * The first phone that works. What was drawn is one thing and what is built is another: everything turns out a
 * little worse than on paper, and more so what is new, dense, thin or fancy. A design with room to spare does
 * not notice. In any other the worst of it becomes a question with three answers.
 */

/** Days that a part made to measure takes. */
const CURE_DAYS = 5;
/** Days for a new mould. The parts inside can be changed overnight, the shell cannot. */
const MOULD_DAYS = 6;

export interface WayOut {
  id: 'first' | 'second' | 'pay';
  /** What gives way for it. */
  gives: Way['gives'] | 'money';
  /** "A battery of 1,000 mAh". */
  what: string;
  /** What stays as it was drawn. */
  keeps: string;
  /** The design after it, to try on the phone. The same design when money keeps it as it is. */
  design: PhoneDesign;
  days: number;
  money: Cents;
}
export interface Prototype {
  /** What is wrong, or what came closest to it. */
  budget: TroubleId;
  /** How it stood on paper and how it came out, both in the unit of the trouble. */
  drawn: Asked;
  real: Asked;
  /** How much is too much, or missing, in the same unit and as `says` writes it. 0 when nothing is. */
  amiss: number;
  /** What was tried on it, and how much of it is used up in the real thing. What is wrong comes last. */
  checks: { id: TroubleId; used: number }[];
  /** "The prototype is 0.2 mm thicker than drawn." With room to spare it says so. */
  says: string;
  place: Place;
  /** Empty when the design passes as it is. */
  ways: WayOut[];
}

const AS_DRAWN = 'Everything as it was drawn';
/** So many things are worth a line. */
const TRIED = 4;

export function prototypeOf({ business, design, project }: Job): Prototype {
  const f = factsOf(design);
  const { seed } = business;
  const all = foundIn(design, seed).sort((a, b) => a.used - b.used);
  // Once it has been answered nothing is wrong with it any more.
  const asked = project.trouble ? null : troubleOf(design, seed, business.trouble);
  const { kind, drawn, real } = asked?.found ?? all.at(-1)!;
  // Whatever else is a little over its limit has been put right with it, so it is not spoken of.
  const passed = all.filter((t) => t.kind !== kind && t.used <= 1).slice(1 - TRIED);
  const checks = [...passed, ...all.filter((t) => t.kind === kind)].map(
    ({ kind: { id }, used }) => ({
      id,
      used,
    }),
  );
  const shape = { budget: kind.id, drawn, real, checks, place: kind.place };
  if (!asked)
    return {
      ...shape,
      amiss: 0,
      ways: [],
      says: 'It works, it closes and it stays cool. Room to spare pays.',
    };
  const { amiss } = asked.found;
  const paid: WayOut = {
    id: 'pay',
    gives: 'money',
    what: kind.paid,
    keeps: AS_DRAWN,
    design,
    days: CURE_DAYS,
    money: priceOf('cure', design.year),
  };
  const [first, second] = asked.ways.map(({ gives, what, keeps, change }, i): WayOut => {
    const after = change(design);
    const mould = ['body', 'frame', 'back'].some(
      (part) => after[part as 'body'] !== design[part as 'body'],
    );
    return {
      id: i ? 'second' : 'first',
      gives,
      what,
      keeps,
      design: after,
      days: mould ? MOULD_DAYS : 0,
      money: 0,
    };
  });
  return { ...shape, amiss, says: kind.says(f, real, amiss), ways: [first!, second!, paid] };
}
