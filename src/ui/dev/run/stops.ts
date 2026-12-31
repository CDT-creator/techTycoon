import {
  type Business,
  develop,
  mayDevelop,
  type Product,
  shelve,
  shelvesToday,
  type StopId,
  weeksFor,
} from '../../../business';
import { newPhone } from '../../../design/defaults';
import { type Klass, template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import type { World } from '../../../state/dev';
import { freeName } from '../../../state/naming';
import type { Screen } from '../../../state/types';
import { after, type Run, run } from './days';

/** Everywhere a phone passes on its way, and the two ends of its sale. */
export type Goal = StopId | 'launch' | 'firstWeek' | 'lastWeek';

/** A company with the phone that is to reach a goal, or why there can be none. */
export type Start = { world: World; id: string } | { why: string };

/** Where a jump ended, and the screens it opens. */
export interface Jump extends Run {
  stack: Screen[];
}
const HOME: Screen[] = [{ name: 'home' }];
export const refused = (world: World, why: string): Jump => ({ world, held: why, stack: HOME });

/** An ordinary phone of today and of a class, or one changed from it, signed and with its own name. */
export function freshPhone(
  { business, designs }: World,
  klass: Klass = 'middle',
  change: (d: PhoneDesign) => PhoneDesign = (d) => d,
): PhoneDesign {
  const { year, day } = shelvesToday(business);
  const { id: _id, createdAt: _made, updatedAt: _then, ...plain } = template(year, klass, day);
  const phone = newPhone(structuredClone(plain));
  return {
    ...change(phone),
    name: freeName('Test phone', designs),
    aim: 'everyday',
    stage: 'locked',
    signedAt: phone.updatedAt,
  };
}

/** Puts a phone on the bench. What stands there is shelved, or launched first where it was ordered. */
export function benched(world: World, phone: PhoneDesign): Start {
  const { project } = world.business;
  let free = world;
  if (project?.order) {
    const launched = run(world, (b) => !b.project, { answer: true });
    if (launched.held) return { why: launched.held };
    free = launched.world;
  } else if (project) free = after(world, shelve(world.business)!);
  const all = { ...free, designs: [phone, ...free.designs] };
  const may = mayDevelop(phone, all.business);
  if (!may.ok) return { why: may.why };
  return { world: after(all, develop(all.business, phone)!), id: phone.id };
}

/** Whether the phone on the bench has a stop still before it, or stands at it. */
export const isAhead = ({ project, day }: Business, stop: StopId): boolean =>
  !!project && (project.waits === stop || project.stops[stop] > day);

const sold = ({ tally }: Product) => tally.weeks.length;
const newestOnSale = ({ products }: Business) => products.findLast((p) => p.closed === null);

/** The phone that can still reach a goal: the one on the bench or in the shops, or a fresh one. */
export function starting(world: World, goal: Goal): Start {
  const { business } = world;
  const { project } = business;
  const bench = project && { world, id: project.design };
  const selling = newestOnSale(business);
  const shop = selling && { world, id: selling.design };
  const fresh = () => benched(world, freshPhone(world));
  switch (goal) {
    case 'launch': {
      const evening = business.showing.find((s) => s.kind === 'launch');
      return evening ? { world, id: evening.design } : (bench ?? fresh());
    }
    case 'firstWeek':
      return shop && sold(selling) <= 1 ? shop : (bench ?? fresh());
    case 'lastWeek':
      return shop ?? bench ?? fresh();
    default:
      return bench && isAhead(business, goal) ? bench : fresh();
  }
}

/** Whether a phone has come to a goal. Whatever lies open besides it has been put away by then. */
function isThere(business: Business, goal: Goal, id: string): boolean {
  const { project, products, showing } = business;
  const [first] = showing;
  if (goal === 'launch') return first?.kind === 'launch' && first.design === id;
  if (first) return false;
  const product = products.find((p) => p.design === id);
  if (goal === 'firstWeek') return !!product && sold(product) >= 1;
  if (goal === 'lastWeek') return !!product && sold(product) >= weeksFor(product.score) - 1;
  return project?.design === id && project.waits === goal;
}
function screenOf(goal: Goal, id: string): Screen {
  if (goal === 'launch') return { name: 'launch', id };
  return goal === 'firstWeek' || goal === 'lastWeek' ? { name: 'product', id } : { name: goal };
}

/** On from a start to a goal, with the plainest answers on the way. */
export function onTo({ world, id }: { world: World; id: string }, goal: Goal): Jump {
  const end = run(world, (b) => isThere(b, goal, id), { answer: true });
  return { ...end, stack: end.held ? HOME : [...HOME, screenOf(goal, id)] };
}

/** To a stop, the evening of a launch or a week of the sale. Every day on the way is played. */
export function jump(world: World, goal: Goal): Jump {
  const start = starting(world, goal);
  return 'why' in start ? refused(world, start.why) : onTo(start, goal);
}
