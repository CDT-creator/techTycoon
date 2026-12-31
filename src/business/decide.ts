import type { BuyerId, PhoneDesign } from '../design/types';
import { yearToday } from './calendar';
import { priceOf } from './level';
import { addSums, book, payFor, spendable } from './money';
import { outlookOf } from './outlook';
import { LEAST_ORDER, orderAt, planOf } from './plan';
import { priceDial } from './price/answers';
import { within } from './rounding';
import { eachOf, soldBy, weeksFor } from './sale/week';
import { drawnToday, mayDevelop } from './standing';
import type { Business, CampaignId, Job, Product, Project } from './types';
import { mendedPile, noBugs, nextRound, pileAfter } from './work/bugCount';
import { labSheetOf, RUSH_DAYS, ROUND_DAYS } from './work/lab';
import { prototypeOf, type WayOut } from './work/prototype';
import { sampleOf, type SampleAnswer } from './work/sample';
import { daysFor, delayed, hurried, scheduleFrom } from './work/schedule';

/**
 * Everything the player can decide. Each decision takes the company as it is and returns it as it
 * is afterwards, or `null` where it cannot be taken. Nothing here waits, draws or saves.
 */
export interface Decided {
  business: Business;
  /** Set when the decision changed the phone itself. */
  design?: PhoneDesign;
}
type Decision = Decided | null;

/** The phone on the bench with everything that is known about it, or null when the bench is free. */
export function jobOf(
  business: Business | null | undefined,
  designs: readonly PhoneDesign[],
): Job | null {
  const project = business?.project;
  const design = project && designs.find((d) => d.id === project.design);
  return design ? { business: business!, project, design, designs } : null;
}

const withProject = (business: Business, change: Partial<Project>): Business => ({
  ...business,
  project: business.project && { ...business.project, ...change },
});

/** Puts a signed phone on the bench. From then on its engineers take what lies in the shops today. */
export function develop(business: Business, signed: PhoneDesign): Decision {
  if (!mayDevelop(signed, business).ok) return null;
  const design = drawnToday(signed, business);
  const stops = scheduleFrom(business.day, daysFor(design, business.products.length === 0));
  const project: Project = {
    design: design.id,
    year: design.year,
    began: business.day,
    stops,
    promised: stops.launch,
    waits: null,
    rounds: 0,
    rushed: false,
    bugs: noBugs(design),
    fault: null,
    asked: null,
    price: null,
    order: null,
    sums: {},
  };
  return { business: { ...business, project }, ...(design !== signed && { design }) };
}

/** Gives the project up. The money that was spent is spent. */
export function shelve(business: Business): Decision {
  const { project } = business;
  if (!project || project.order) return null;
  return { business: { ...business, project: null } };
}

/** Answers the prototype. `ok` when it asked nothing. */
export function answerPrototype(job: Job, id: WayOut['id'] | 'ok'): Decision {
  const { business, project } = job;
  if (project.waits !== 'prototype') return null;
  const { ways, budget: trouble } = prototypeOf(job);
  if (id === 'ok') return ways.length ? null : { business: withProject(business, { waits: null }) };
  const way = ways.find((w) => w.id === id);
  if (!way || way.money > spendable(business, yearToday(business))) return null;
  const next = withProject(business, {
    waits: null,
    trouble,
    stops: delayed(project.stops, business.day, way.days),
  });
  const known = { ...next, trouble };
  return {
    business: way.money ? payFor(known, { cure: -way.money }) : known,
    ...(way.design !== job.design && { design: way.design }),
  };
}

/** Answers the test lab. Another round costs its days first, and then the lab asks again. */
export function answerLab(job: Job, id: 'rush' | 'plan' | 'round'): Decision {
  const { business, project } = job;
  const choice = project.waits === 'lab' && labSheetOf(job).choices.find((c) => c.id === id);
  if (!choice || choice.money > spendable(business, yearToday(business))) return null;
  const { stops, rounds, bugs } = project;
  if (id === 'rush')
    return {
      business: withProject(business, {
        waits: null,
        rushed: true,
        stops: hurried(stops, business.day, RUSH_DAYS),
      }),
    };
  if (id === 'plan')
    return { business: withProject(business, { waits: null, bugs: mendedPile(bugs) }) };
  const again = withProject(business, {
    waits: null,
    rounds: rounds + 1,
    bugs: nextRound(bugs, rounds + 1),
    stops: { ...delayed(stops, business.day, ROUND_DAYS), lab: business.day + ROUND_DAYS },
  });
  return { business: payFor(again, { test: -choice.money }) };
}

/** Answers the factory. `ok` when the first phones came out well. */
export function answerSample(job: Job, id: SampleAnswer['id'] | 'ok'): Decision {
  const { business, project } = job;
  const { fault, stops } = project;
  if (project.waits !== 'sample' || !fault) return null;
  if (id === 'ok')
    return fault.answer === 'open' ? null : { business: withProject(business, { waits: null }) };
  const answer = sampleOf(job).answers.find((a) => a.id === id);
  if (!answer || answer.money > spendable(business, yearToday(business))) return null;
  const done = { fix: 'fixed', ship: 'shipped', change: 'changed' } as const;
  const next = withProject(business, {
    waits: null,
    // What the rig has shown was shown by the phone as it was.
    ...(id === 'change' && project.trials && { trials: { ...project.trials, shown: {} } }),
    ...(id === 'change' && { bugs: pileAfter(project.bugs, answer.design) }),
    fault: { ...fault, answer: done[id] },
    stops: delayed(stops, business.day, answer.days),
  });
  return {
    business: answer.money ? payFor(next, { fix: -answer.money }) : next,
    ...(id === 'change' && { design: answer.design }),
  };
}

/** The price and the buyers stay open from the price stop until the order. */
const open = ({ project }: Job) =>
  !project.order && (project.waits === 'price' || project.waits === 'plan');

/** Chooses who it is for. The price goes back to what they find fair. */
export function aimAt(job: Job, group: BuyerId): Decision {
  if (!open(job) || job.design.aim === group) return null;
  return { business: job.business, design: { ...job.design, aim: group } };
}
export function setPrice(job: Job, price: number): Decision {
  if (!open(job)) return null;
  const { min, max } = priceDial(outlookOf(job).fair.price);
  const dollars = Math.round(within(price, min, max));
  const { price: set } = job.project;
  // Said again it is no decision, or two tabs would never stop telling each other.
  if (set?.group === job.design.aim && set.dollars === dollars) return { business: job.business };
  return { business: withProject(job.business, { price: { group: job.design.aim, dollars } }) };
}
/** Asks the group what it thinks, which narrows the forecast. */
export function askMarket(job: Job): Decision {
  const { business, project, design } = job;
  const cost = priceOf('market', project.year);
  if (!open(job) || project.asked === design.aim) return null;
  if (cost > spendable(business, yearToday(business))) return null;
  return { business: payFor(withProject(business, { asked: design.aim }), { market: -cost }) };
}
/** Leaves the price as it is for now and gets on with the plan. */
export function settlePrice(job: Job): Decision {
  if (job.project.waits !== 'price') return null;
  return { business: withProject(job.business, { waits: null }) };
}

/** Signs the order. From here on nothing about the phone can change. */
export function order(job: Job, units: number, campaign: CampaignId): Decision {
  const { business, project } = job;
  if (project.waits !== 'plan' || project.order || !Number.isInteger(units)) return null;
  const plan = planOf(job);
  const answer = orderAt(plan, units, campaign);
  if (answer.refused) return null;
  const { outlook, price, unitCost } = plan;
  const next = withProject(business, {
    waits: null,
    price: { group: job.design.aim, dollars: price },
    order: {
      day: business.day,
      units,
      unitCost,
      campaign,
      campaignCost: plan.campaigns[campaign].cost,
      reach: outlook.reach(campaign),
      quiet: outlook.reach('none'),
      fans: business.fans,
      phones: outlook.phones(price, campaign),
      score: outlook.score(price),
    },
  });
  return { business: payFor(next, { production: -answer.cost }) };
}

/** Days a second order takes, and the fewest phones in it. */
export const REORDER_DAYS = 20;
export const LEAST_REORDER = 2 * LEAST_ORDER;

const withProduct = (business: Business, product: Product): Business => ({
  ...business,
  products: business.products.map((p) => (p.design === product.design ? product : p)),
});

/** Whether there is time for a second order before the shelf life is over, and why not. */
export function mayReorder(product: Product, today: number): string | null {
  if (product.closed !== null) return 'Its sale is over.';
  if (product.coming)
    return `${product.coming.units.toLocaleString('en-GB')} more are on their way already.`;
  const ends = product.launched + weeksFor(product.score) * 7;
  // They have to be there for at least one more week of sales.
  if (today + REORDER_DAYS > ends - 7) return 'A second order would arrive when nobody wants it.';
  return null;
}
export function reorder(business: Business, id: string, units: number): Decision {
  const product = business.products.find((p) => p.design === id);
  if (!product || mayReorder(product, business.day) || !Number.isInteger(units)) return null;
  const cost = units * eachOf(product).reordered;
  if (units < LEAST_REORDER || cost > spendable(business, yearToday(business))) return null;
  const sums = { reorder: -cost };
  return {
    business: {
      ...withProduct(business, {
        ...product,
        coming: { units, arrives: business.day + REORDER_DAYS },
        sums: addSums(product.sums, sums),
      }),
      money: book(business, sums, id),
    },
  };
}

/** Ends a sale. What is left goes for two fifths of its cost, phones on their way included. */
export function clear(business: Business, id: string): Decision {
  const product = business.products.find((p) => p.design === id);
  if (!product || product.closed !== null) return null;
  const { tally, coming } = product;
  const made = product.made + (coming?.units ?? 0);
  const cleared = made - soldBy(tally);
  const sums = { clearance: cleared * eachOf(product).cleared };
  const closed: Product = {
    ...product,
    made,
    cleared,
    coming: null,
    closed: business.day,
    tally: { ...tally, stock: 0 },
    sums: addSums(product.sums, sums),
  };
  return {
    business: {
      ...withProduct(business, closed),
      money: book(business, sums, id),
      showing: [...business.showing, { kind: 'closed', design: id }],
    },
  };
}
