import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../../design/worked';
import type { Milestone, Project } from '../types';

/** The first phone of a company takes this long, whatever is in it. */
const FIRST = 60;
/** Later ones take the days of their features on top of the shorter time, up to a limit. */
const LATER = 45;
const LONGEST = 75;

/** Where each milestone stands on the way, as a share of all the days. */
const WAY: Record<Milestone, number> = {
  prototype: 1 / 6,
  lab: 1 / 3,
  sample: 1 / 2,
  price: 2 / 3,
  plan: 3 / 4,
  campaign: 11 / 12,
  launch: 1,
};
export const milestones = Object.keys(WAY) as Milestone[];

export const daysFor = (design: PhoneDesign, first: boolean) =>
  first ? FIRST : Math.min(LONGEST, LATER + figuresOf(design).work.days);

export const scheduleFrom = (day: number, days: number) =>
  Object.fromEntries(
    milestones.map((id) => [id, day + Math.round(days * WAY[id])]),
  ) as Project['stops'];

/** Extra days at a stop move everything after it. */
export function delayed(stops: Project['stops'], today: number, days: number): Project['stops'] {
  return Object.fromEntries(
    Object.entries(stops).map(([id, day]) => [id, day > today ? day + days : day]),
  ) as Project['stops'];
}

/** Days saved are taken off all that is still to come, a little from each stretch. */
export function hurried(stops: Project['stops'], today: number, days: number): Project['stops'] {
  const left = stops.launch - today;
  const share = Math.max(0, left - days) / left;
  return Object.fromEntries(
    Object.entries(stops).map(([id, day]) => [
      id,
      day > today ? today + Math.max(1, Math.round((day - today) * share)) : day,
    ]),
  ) as Project['stops'];
}

/** The dates as they would be after an answer that takes some days, or saves some. */
export const moved = (stops: Project['stops'], today: number, days: number): Project['stops'] =>
  days < 0 ? hurried(stops, today, -days) : delayed(stops, today, days);
