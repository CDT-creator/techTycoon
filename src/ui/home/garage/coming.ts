import {
  type Business,
  type Cents,
  dateOn,
  heardOf,
  monthlyOf,
  priceOf,
  pulseOf,
  type StopId,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { ObjectId } from '../../lab/objects';

/** Something that stands on the calendar already. */
export interface Coming {
  key: string;
  /** Days since the opening of the company. */
  day: number;
  picture: ObjectId;
  what: string;
  /** What is known about it: a phone, a number. */
  about?: string;
  /** Money that goes out on that day whatever is decided. */
  costs?: Cents;
}

/** How each stop of a project is called, and its picture. */
export const STOPS: Record<StopId | 'launch', { name: string; picture: ObjectId }> = {
  prototype: { name: 'Prototype', picture: 'prototype' },
  lab: { name: 'Test lab', picture: 'testlab' },
  sample: { name: 'Factory sample', picture: 'factory' },
  price: { name: 'Price', picture: 'shop' },
  plan: { name: 'Stock order', picture: 'stock' },
  launch: { name: 'Launch day', picture: 'star' },
};

/** How far ahead the calendar looks. */
const AHEAD = 92;

/**
 * What is coming, the nearest first: what is agreed, and the phones of rivals that people have heard of. Nothing says
 * what those will be like, and parts are never news beforehand.
 */
export function comingUp(business: Business, designs: readonly PhoneDesign[]): Coming[] {
  const { day, project, products } = business;
  const name = (id: string) => designs.find((d) => d.id === id)?.name ?? '';
  const { total, hired } = monthlyOf(business);
  const list: Coming[] = monthEnds(business).map((at) => ({
    key: `pay ${at}`,
    day: at,
    picture: 'cash',
    what: 'Pay and rent',
    ...(hired && { about: `with ${hired} hired` }),
    costs: total,
  }));
  for (const { rival, day: at } of heardOf(business))
    list.push({
      key: `rival ${rival.design.id}`,
      day: at,
      picture: 'rival',
      what: `${rival.company.name} has something new`,
      about: 'People will talk of nothing else for a while.',
    });
  if (project) {
    const about = name(project.design);
    const bills: Partial<Record<StopId | 'launch', Cents>> = {
      ...(!project.rounds && { lab: priceOf('test', project.year) }),
      sample: priceOf('tooling', project.year),
    };
    for (const id of Object.keys(STOPS) as (keyof typeof STOPS)[])
      if (project.stops[id] > day)
        list.push({
          key: id,
          day: project.stops[id],
          picture: STOPS[id].picture,
          what: STOPS[id].name,
          about,
          ...(bills[id] && { costs: bills[id] }),
        });
    if (project.order?.campaignCost && project.stops.campaign > day)
      list.push({
        key: 'campaign',
        day: project.stops.campaign,
        picture: 'campaign',
        what: 'The campaign begins',
        about,
        costs: project.order.campaignCost,
      });
  }
  for (const product of products) {
    if (product.closed !== null) continue;
    const about = name(product.design);
    const { week, weeks, days } = pulseOf(product, day);
    const last = week + 1 >= weeks;
    list.push({
      key: `week ${product.design}`,
      day: day + days,
      picture: last ? 'tick' : 'forecast',
      what: last ? 'Last week of sales' : `Week ${week + 1} is counted`,
      about,
    });
    if (!last)
      list.push({
        key: `end ${product.design}`,
        day: product.launched + weeks * 7,
        picture: 'tick',
        what: 'Its time in the shops is over',
        about,
      });
    if (product.coming)
      list.push({
        key: `more ${product.design}`,
        day: product.coming.arrives,
        picture: 'truck',
        what: `${product.coming.units.toLocaleString('en-GB')} more arrive`,
        about,
      });
  }
  return list.filter((c) => c.day - day <= AHEAD).toSorted((a, b) => a.day - b.day);
}

/** The days on which pay and rent are due, as far as the calendar looks. */
const monthEnds = ({ opened, day }: Business): number[] =>
  Array.from({ length: AHEAD }, (_, i) => day + 1 + i).filter(
    (at) => dateOn(opened, at + 1).day === 1,
  );
