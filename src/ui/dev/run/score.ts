import {
  aimAt,
  answerLab,
  type Business,
  jobOf,
  outlookOf,
  priceDial,
  printed,
  setPrice,
  settlePrice,
} from '../../../business';
import { buyers } from '../../../design/buyers';
import { klasses } from '../../../design/templates';
import type { BuyerId } from '../../../design/types';
import type { World } from '../../../state/dev';
import { after, run } from './days';
import { benched, freshPhone, type Jump, onTo, refused, type Start } from './stops';

/** One price for one group, and the score that the reviewers would really print. */
interface Offer {
  start: { world: World; id: string };
  group: BuyerId;
  price: number;
  score: number;
  /** How far the price is from a fair one, as a share of it. */
  off: number;
}
const atPrice = ({ project }: Business) =>
  !!project && (project.waits === 'price' || project.waits === 'plan');

/** The same phone for another group. */
function aimed(world: World, group: BuyerId): World {
  const decided = aimAt(jobOf(world.business, world.designs)!, group);
  return decided ? after(world, decided) : world;
}
function priced(world: World, price: number): World {
  const set = setPrice(jobOf(world.business, world.designs)!, price);
  const next = set ? after(world, set) : world;
  const settled = settlePrice(jobOf(next.business, next.designs)!);
  return settled ? after(next, settled) : next;
}
const scoreOf = ({ world, id }: { world: World; id: string }) =>
  world.business.products.find((p) => p.design === id);

/**
 * Every score this phone can still get. It is launched once in thought for each group, at its fair
 * price. Of the four parts only Value goes by the price, so the other prices follow from that.
 */
function offersFrom(start: { world: World; id: string }): Offer[] {
  return buyers.flatMap(({ id: group }) => {
    const world = aimed(start.world, group);
    const outlook = outlookOf(jobOf(world.business, world.designs)!);
    const fair = outlook.fair.price;
    const launched = onTo({ world: priced(world, fair), id: start.id }, 'launch');
    const product = scoreOf({ world: launched.world, id: start.id });
    if (!product) return [];
    const { min, max } = priceDial(fair);
    const { fit, reliability, design } = product.parts;
    return Array.from({ length: Math.floor(max - min) + 1 }, (_, i): Offer => {
      const price = min + i;
      const score = printed(fit + reliability + design + outlook.parts(price).value);
      return { start, group, price, score, off: Math.abs(price / fair - 1) };
    });
  });
}
/** The same phone after every round that the lab offers: fewer bugs, and reviewers who like that. */
function thorough(start: Start): Start {
  if ('why' in start) return start;
  let { world } = start;
  for (;;) {
    const atLab = run(world, (b) => b.project?.waits === 'lab', { answer: true });
    const job = !atLab.held && jobOf(atLab.world.business, atLab.world.designs);
    const again = job && answerLab(job, 'round');
    if (!again) return { world: atLab.world, id: start.id };
    world = after(atLab.world, again);
  }
}

const best = (offers: Offer[], wanted: number) => {
  const miss = ({ score }: Offer) => printed(Math.abs(score - wanted));
  return offers.toSorted((a, b) => miss(a) - miss(b) || a.off - b.off)[0];
};

/**
 * To launch evening with a score, or the nearest one there is. Nothing is invented: the phone, its
 * buyers and its price are chosen so that the reviewers come to it by themselves.
 */
export function launchWith(world: World, wanted: number): Jump {
  const { project } = world.business;
  const own: Start[] = project && !project.order ? [{ world, id: project.design }] : [];
  const offersOf = (starts: Start[]) =>
    starts.flatMap((start) => {
      if ('why' in start) return [];
      const { world: open, held } = run(start.world, atPrice, { answer: true });
      return held ? [] : offersFrom({ world: open, id: start.id });
    });
  let choice = best(offersOf(own), wanted);
  if (choice?.score !== wanted) {
    const fresh = klasses.map((klass) => benched(world, freshPhone(world, klass)));
    choice = best(
      [
        ...(choice ? [choice] : []),
        ...offersOf(fresh.flatMap((start) => [start, thorough(start)])),
      ],
      wanted,
    );
  }
  if (!choice)
    return refused(world, 'No phone comes as far as its launch from here. Set the cash first.');
  const { start, group, price } = choice;
  const end = onTo({ world: priced(aimed(start.world, group), price), id: start.id }, 'launch');
  const given = scoreOf({ world: end.world, id: start.id });
  const near = given && printed(given.score) !== wanted;
  return near
    ? {
        ...end,
        held: `The nearest an ordinary phone of today can come is ${printed(given.score).toFixed(1)}.`,
      }
    : end;
}
