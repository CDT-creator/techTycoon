import {
  advance,
  answerLab,
  answerPrototype,
  answerSample,
  type Business,
  type CampaignId,
  type Decided,
  jobOf,
  largestOrder,
  LEAST_ORDER,
  order,
  planOf,
  seen,
  settlePrice,
  type StopId,
  suitingOrder,
  waitingFor,
} from '../../../business';
import type { World } from '../../../state/dev';

/** Where a run of days came to an end, and why, where it was not where it should have. */
export interface Run {
  world: World;
  held: string | null;
}
export const nameOf = ({ designs }: World, id: string) =>
  designs.find((d) => d.id === id)?.name ?? 'A phone';

export const STOP_NAMES: Record<StopId, string> = {
  prototype: 'the prototype',
  lab: 'the test lab',
  sample: 'the factory',
  price: 'the price',
  plan: 'the launch plan',
};

export const NO_MONEY = 'The money is gone, and the bank lends no more. Set the cash first.';

/** The company after a decision, with the phone where that changed as well. */
export const after = ({ designs }: World, { business, design }: Decided): World => ({
  business,
  designs: design ? designs.map((d) => (d.id === design.id ? design : d)) : designs,
});

/** The usual order for the middle of the forecast, or as many as there is money for. */
function usualOrder(world: World): Decided | null {
  const job = jobOf(world.business, world.designs)!;
  const plan = planOf(job);
  const ways: CampaignId[] = ['medium', 'none'];
  for (const campaign of ways) {
    const units = Math.min(suitingOrder(plan, campaign), largestOrder(plan, campaign));
    if (units >= LEAST_ORDER) return order(job, units, campaign);
  }
  return null;
}

/**
 * Gives the plainest answer to the question that waits: whatever changes least and costs least. Null
 * where there is no money for any.
 */
export function plainAnswer(world: World): World | null {
  const job = jobOf(world.business, world.designs);
  const answers: Record<StopId, () => Decided | null> = {
    prototype: () =>
      answerPrototype(job!, 'ok') ?? answerPrototype(job!, 'first') ?? answerPrototype(job!, 'pay'),
    lab: () => answerLab(job!, 'plan'),
    sample: () =>
      answerSample(job!, 'ok') ?? answerSample(job!, 'fix') ?? answerSample(job!, 'ship'),
    price: () => settlePrice(job!),
    plan: () => usualOrder(world),
  };
  const decided = job?.project.waits ? answers[job.project.waits]() : null;
  return decided && after(world, decided);
}

/** The longest any run goes on: past the last year from the first one, with every paper on the way. */
const MOST = 20_000;

interface Way {
  /** Whether questions on the bench get the plainest answer. Otherwise the run ends there. */
  answer: boolean;
}

/**
 * Lets days pass, one by one and by the rules, until `there`. News, launches and closing pages are
 * put away on the way. A doubted claim needs an answer that nobody can give for the player.
 */
export function run(from: World, there: (business: Business) => boolean, { answer }: Way): Run {
  let world = from;
  for (let i = 0; i < MOST; i++) {
    const { business, designs } = world;
    if (there(business)) return { world, held: null };
    const waiting = waitingFor(business);
    if (!waiting) world = { designs, business: advance(business, designs).business };
    else if (waiting.for === 'money') return { world, held: NO_MONEY };
    else if (waiting.for === 'eyes') {
      const { showing } = waiting;
      if (showing.kind === 'claim')
        return { world, held: `Somebody doubts the box of ${nameOf(world, showing.design)}.` };
      world = { designs, business: seen(business, showing) };
    } else {
      const next = answer && plainAnswer(world);
      if (!next) {
        const why = answer ? 'There is not enough money to answer' : 'An answer is wanted at';
        return { world, held: `${why} ${STOP_NAMES[waiting.stop]}.` };
      }
      world = next;
    }
  }
  return { world, held: 'That never came.' };
}

/** So many days on. Stops where the clock would stop for an answer. */
export const skip = (world: World, days: number): Run => {
  const until = world.business.day + days;
  return run(world, ({ day }) => day >= until, { answer: false });
};

/** To a day, counted from the opening. Questions on the way get the plainest answer. */
export const goToDay = (world: World, target: number): Run =>
  run(world, ({ day }) => day >= target, { answer: true });

/** Days in which a company with nothing to ask is given up on. */
const YEAR = 366;
/** To the next thing that wants the player: a question, a launch, a closing page or a doubt. */
export function toNext(world: World): Run {
  const { day, showing } = world.business;
  const [now] = showing;
  // What lies open has been seen by whoever presses this, but a doubt has to be answered.
  const from = now && now.kind !== 'claim' ? seen(world.business, now) : world.business;
  const wants = (b: Business) =>
    !!b.showing[0] && b.showing[0].kind !== 'year' && b.showing[0].kind !== 'first';
  const { world: to, held } = run(
    { ...world, business: from },
    (b) => wants(b) || (!b.showing.length && !!b.project?.waits) || b.day >= day + YEAR,
    { answer: false },
  );
  const nothing = !held && !waitingFor(to.business);
  return { world: to, held: nothing ? 'Nothing asked for you in a whole year.' : held };
}
