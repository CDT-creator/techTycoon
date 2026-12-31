import { dateOn, dateText, type Job, moved, paymentName, shortDate } from '../../business';
import type { Cents, PaymentKind } from '../../business';
import type { PhoneDesign } from '../../design/types';
import type { unitsFor } from '../design/units';
import type { ObjectId } from '../lab/objects';
import { type ReadoutId, readingsOf } from '../lab/readings';
import { storyOf } from '../lab/sheet/stories';
import { daysText, dollars } from './costs';
import type { Story } from './Story';

/** One line of the column beside the phone. */
export interface Figure {
  id: string;
  picture: ObjectId;
  text: string;
  /** Said after the number, smaller. */
  unit?: string;
  label: string;
  /** Past its limit. */
  over?: boolean;
  /** What the answer that is shown does to it: "+0.4 mm". `text` is already the figure after it. */
  change?: string;
  tone?: 'good' | 'bad';
  /** Told by a tap on it. */
  story?(): Story;
}

/** Cash, and what an answer takes from it. */
export function cashFigure({ business, project }: Job, cost: Cents = 0): Figure {
  const cash = business.money.cash - cost;
  return {
    id: 'cash',
    picture: 'cash',
    text: dollars(cash),
    label: 'in the bank',
    over: cash < 0,
    ...(cost && { change: dollars(-cost), tone: 'bad' as const }),
    story: () => {
      const spent = Object.entries(project.sums) as [PaymentKind, Cents][];
      return {
        picture: 'cash',
        figure: dollars(cash),
        about: 'in the bank',
        says: spent.length
          ? 'What this phone has cost so far. Pay and rent go out at the end of every month, on top of it.'
          : 'This phone has cost nothing yet. Pay and rent go out at the end of every month.',
        heading: 'Spent on this phone',
        lines: spent.map(([kind, sum]) => ({
          label: paymentName(kind),
          amount: Math.abs(sum),
          text: dollars(Math.abs(sum)),
        })),
      };
    },
  };
}

/** The day it goes on sale, and how far an answer moves it. */
export function launchFigure({ business, project }: Job, days = 0): Figure {
  const { launch } = moved(project.stops, business.day, days);
  const date = dateOn(business.opened, launch);
  const late = launch - project.promised;
  return {
    id: 'launch',
    picture: 'calendar',
    text: shortDate(date),
    label: 'launch day',
    ...(days && { change: daysText(days), tone: days > 0 ? ('bad' as const) : ('good' as const) }),
    story: () => ({
      picture: 'calendar',
      figure: dateText(date),
      about: 'launch day',
      says:
        late > 0
          ? `That is ${late} ${late === 1 ? 'day' : 'days'} later than planned. The shops hold its place for five days. After that every day costs 2% of the room they give it.`
          : late < 0
            ? `That is ${-late} ${late === -1 ? 'day' : 'days'} sooner than planned. Every day early wins 1.4% more room in the shops.`
            : 'Just as planned. The shops would hold its place for five days more. After that every day costs 2% of the room they give it.',
    }),
  };
}

/** "The launch stays on 2 March." Said in the garage, once a question has been answered. */
export function launchSentence({ business, project }: Job, days: number): string {
  const { launch } = moved(project.stops, business.day, days);
  return `The launch ${days ? 'moves to' : 'stays on'} ${shortDate(dateOn(business.opened, launch))}.`;
}

type Units = ReturnType<typeof unitsFor>;

/** What the phone is like, and what the answer that is shown changes in it. The same figures as in the lab. */
export function phoneFigures(
  design: PhoneDesign,
  tried: PhoneDesign,
  units: Units,
  ids: readonly ReadoutId[] = ['hours', 'thickness', 'weight', 'heat', 'cost'],
): Figure[] {
  const now = readingsOf(design, units);
  const then = readingsOf(tried, units);
  return ids.map((id): Figure => {
    const at = now.findIndex((r) => r.id === id);
    const [was, is] = [now[at]!, then[at]!];
    const by = is.value - was.value;
    return {
      id,
      picture: is.picture,
      text: is.text,
      ...(is.unit && { unit: is.unit }),
      label: is.label,
      over: is.over,
      ...(Math.abs(by) >= is.step && {
        change: is.change(by),
        ...(is.better && { tone: by * is.better > 0 ? ('good' as const) : ('bad' as const) }),
      }),
      story: () => ({ picture: is.picture, ...storyOf(id, tried, units) }),
    };
  });
}
