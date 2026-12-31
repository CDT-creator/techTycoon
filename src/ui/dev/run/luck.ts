import {
  advance,
  type BudgetId,
  type Business,
  claimDial,
  factoryRisk,
  type FactoryFault,
  jobOf,
  prototypeOf,
  type Range,
  type TroubleId,
  troubleOf,
  waitingFor,
} from '../../../business';
import { catalog } from '../../../design/catalog';
import { isOut } from '../../../design/days';
import { limits } from '../../../design/engineering';
import { type Klass, klasses } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import type { World } from '../../../state/dev';
import { run } from './days';
import {
  benched,
  freshPhone,
  isAhead,
  type Jump,
  onTo,
  refused,
  type Start,
  starting,
} from './stops';

/** More than enough for anything that one phone in a hundred meets. */
const TRIES = 2000;

/**
 * One day as it goes with other luck. The rules draw by the seed of the company, so another seed is
 * tried for this day until it brings what is wanted. Then the company has its own seed again, and
 * with it everything the player has been told already.
 */
function luckyDay(world: World, lucky: (business: Business) => boolean): World | null {
  const { business, designs } = world;
  for (let seed = 1; seed <= TRIES; seed++) {
    const next = advance({ ...business, seed }, designs).business;
    if (lucky(next)) return { designs, business: { ...next, seed: business.seed } };
  }
  return null;
}

/** On to the last evening before a day of the project, with nothing left to answer or to see. */
const eveOf = (world: World, stop: 'lab' | 'launch') =>
  run(world, (b) => b.project?.stops[stop] === b.day + 1 && !waitingFor(b), { answer: true });

/** The evening before the first round in the lab: of the phone on the bench, or of a fresh one. */
function beforeLab(world: World): Start {
  const { project } = world.business;
  const start =
    project && project.rounds === 0 && isAhead(world.business, 'lab')
      ? { world, id: project.design }
      : benched(world, freshPhone(world));
  if ('why' in start) return start;
  const eve = eveOf(start.world, 'lab');
  return eve.held ? { why: eve.held } : { world: eve.world, id: start.id };
}
const oneDayOn = ({ business, designs }: World) => advance(business, designs).business;

/** How many bugs may stay hidden after the first round. The rules draw one of these numbers. */
export function hiddenBugs(world: World): Range | null {
  const start = beforeLab(world);
  return 'why' in start ? null : oneDayOn(start.world).project!.bugs.guess;
}
/** To the test lab, with so many bugs that nobody has found. */
export function labWith(world: World, hidden: number): Jump {
  const start = beforeLab(world);
  if ('why' in start) return refused(world, start.why);
  const drawn = luckyDay(start.world, (b) => b.project!.bugs.hidden.length === hidden);
  if (!drawn) return refused(world, `This phone cannot have ${hidden} hidden bugs.`);
  return onTo({ world: drawn, id: start.id }, 'lab');
}

/** A phone at the factory, and what may go wrong with it. */
export interface AtFactory {
  /** Null for the phone on the bench. */
  klass: Klass | null;
  jump: Jump;
  faults: { id: string; name: string }[];
}
/** The phone on the bench, if the factory is still before it, and an ordinary one of each class. */
export function atFactory(world: World): AtFactory[] {
  const { business } = world;
  const own = isAhead(business, 'sample') ? [null] : [];
  return [...own, ...klasses].flatMap((klass) => {
    const start = klass ? benched(world, freshPhone(world, klass)) : starting(world, 'sample');
    if ('why' in start) return [];
    const jump = onTo(start, 'sample');
    const job = jobOf(jump.world.business, jump.world.designs);
    return jump.held || !job ? [] : [{ klass, jump, faults: factoryRisk(job.design).risks }];
  });
}
/** The first phones with this fault, or without any. Only for one of the faults that phone may have. */
export function sampleWith({ jump }: AtFactory, fault: string | null): Jump {
  const { business, designs } = jump.world;
  const drawn: FactoryFault = fault ? { id: fault, answer: 'open' } : { id: '', answer: 'clean' };
  const project = { ...business.project!, fault: drawn };
  return { ...jump, world: { designs, business: { ...business, project } } };
}

/** Ever harder on one budget, step by step. */
const STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const inside = (d: PhoneDesign, values: Partial<PhoneDesign['inside']>): PhoneDesign => ({
  ...d,
  inside: { ...d.inside, ...values },
});
const battery = (d: PhoneDesign, share: number) =>
  inside(d, { battery: Math.round((d.inside.battery * share) / 50) * 50 });
const STRAINED: Record<BudgetId, (d: PhoneDesign) => PhoneDesign[]> = {
  hours: (d) => STEPS.map((n) => battery(d, 1 - n * 0.05)),
  // More battery makes a phone too thick before it is too full, so it gets narrower and thicker.
  space: (d) =>
    [0, 0.8].flatMap((more) =>
      STEPS.map((n) => {
        const width = d.body.width - n * limits.width.step * 2;
        return { ...d, body: { ...d.body, width, thickness: d.body.thickness + more } };
      }),
    ),
  thickness: (d) =>
    STEPS.map((n) => {
      const thickness = Number((d.body.thickness - n * limits.thickness.step * 2).toFixed(1));
      return { ...d, body: { ...d.body, thickness } };
    }),
  heat: (d) =>
    catalog.chips
      .filter((chip) => isOut(chip, d) && d.inside.ram <= chip.maxRam)
      .toSorted((a, b) => a.power - b.power)
      .flatMap((chip) =>
        catalog.coolings
          .filter((c) => isOut(c, d))
          .map((c) => inside(d, { chip: chip.id, cooling: c.id })),
      ),
};
/** How many companies' luck is tried on each phone. */
const LUCKS = 60;

/** Phones of today that may have this trouble, the ordinary ones first. */
const suspects = (world: World, trouble: TroubleId): PhoneDesign[] => {
  const plain = klasses.map((klass) => freshPhone(world, klass));
  const strain = trouble in STRAINED ? STRAINED[trouble as BudgetId] : null;
  return strain ? [...plain, ...plain.flatMap(strain)] : plain;
};

/**
 * A phone of today whose prototype has this trouble, waiting to be answered. What goes wrong follows from
 * the design and the luck of the company, so a test company keeps the luck that brought it.
 */
export function prototypeWith(world: World, trouble: TroubleId): Jump {
  const { business, designs } = world;
  const plain = benched(world, freshPhone(world));
  if ('why' in plain) return refused(world, plain.why);
  for (const design of suspects(world, trouble))
    for (let seed = 1; seed <= LUCKS; seed++) {
      if (troubleOf(design, seed, business.trouble)?.found.kind.id !== trouble) continue;
      const start = benched({ designs, business: { ...business, seed } }, design);
      if ('why' in start) break;
      if (prototypeOf(jobOf(start.world.business, start.world.designs)!).budget === trouble)
        return onTo(start, 'prototype');
    }
  return refused(world, 'No ordinary phone of today has this trouble.');
}

/** Launch evening of a phone whose box promises far too much, and a reviewer who has measured it. */
export function caughtLying(world: World): Jump {
  const phone = freshPhone(world, 'middle', (d) => {
    const claims = [{ kind: 'hours' as const, value: claimDial('hours', d.year).max }];
    return { ...d, box: { ...d.box, claims } };
  });
  const start = benched(world, phone);
  if ('why' in start) return refused(world, start.why);
  const { id } = start;
  const eve = eveOf(start.world, 'launch');
  if (eve.held) return refused(world, eve.held);
  const isDoubted = (b: Business) => b.showing.some((s) => s.kind === 'claim' && s.design === id);
  const drawn = luckyDay(eve.world, isDoubted);
  if (!drawn) return refused(world, 'Nobody found out, whatever the luck.');
  const { world: caught } = run(drawn, (b) => b.showing[0]?.kind === 'claim', { answer: true });
  return { world: caught, held: null, stack: [{ name: 'home' }, { name: 'doubt', id }] };
}
