/** Players for the tests: somebody who opens a company and takes a phone all the way. */
import type { PhoneDesign } from '../../design/types';
import { advance, seen, waitingFor } from '../advance';
import * as decide from '../decide';
import { opened } from '../open';
import { outlookOf } from '../outlook';
import { largestOrder, planOf, suitingOrder } from '../plan';
import { waitsFor } from '../standing';
import type { Business, CampaignId, Happening, Job, StopId } from '../types';

/** A company with a phone on the bench, and everything that happened to it so far. */
export interface Game {
  business: Business;
  designs: PhoneDesign[];
  happenings: Happening[];
}
/** A company that puts a phone on the bench as soon as it can: today, or once its last part has come. */
export function benched(company: Business, design: PhoneDesign): Game {
  let { day } = company;
  while (waitsFor(design, { ...company, day }).length) day++;
  const { business, design: dated = design } = decide.develop({ ...company, day }, design)!;
  return { business, designs: [dated], happenings: [] };
}
/** A company that opened for this phone. */
export function startGame(design: PhoneDesign, seed = 1): Game {
  return benched(opened(design.year, seed), design);
}
export const benchOf = ({ business, designs }: Game): Job => decide.jobOf(business, designs)!;

export function take(game: Game, decided: decide.Decided | null): Game {
  if (!decided) throw new Error('The rules did not allow that');
  const { business, design } = decided;
  const designs = game.designs.map((d) => (d.id === design?.id ? design : d));
  return { ...game, business, designs };
}
/** Whatever the clock stands still for has been looked at. */
export const seenNow = (business: Business): Business =>
  business.showing[0] ? seen(business, business.showing[0]) : business;

/** Days until something waits. The papers are looked at and put away on the way. */
export function untilStop(game: Game, most = 400): Game {
  let { business } = game;
  const happenings = [...game.happenings];
  const onlyNews = () => business.showing[0]?.kind === 'first';
  for (let i = 0; i < most && (onlyNews() || !waitingFor(business)); i++) {
    if (onlyNews()) {
      business = seenNow(business);
      continue;
    }
    const day = advance(business, game.designs);
    business = day.business;
    happenings.push(...day.happenings);
  }
  return { ...game, business, happenings };
}

export interface Style {
  prototype?: 'first' | 'second' | 'pay';
  rounds?: 1 | 2 | 3;
  rush?: boolean;
  fault?: 'fix' | 'ship' | 'change';
  ask?: boolean;
  /** The price as a share of the fair one. */
  price?: number;
  campaign?: CampaignId;
  /** The order, out of the middle of the forecast. */
  units?: (middle: number, job: Job) => number;
}
/** Plays a phone from the bench to its closing page in one style. */
export function playThrough(
  design: PhoneDesign,
  seed: number,
  style: Style = {},
  company: Business = opened(design.year, seed),
): Game {
  let game = benched(company, design);
  for (let i = 0; i < 40; i++) {
    game = untilStop(game);
    const waiting = waitingFor(game.business);
    if (!waiting) throw new Error('Nothing waits');
    if (waiting.for === 'money') return game;
    if (waiting.for === 'eyes') {
      if (waiting.showing.kind === 'closed') return game;
      game = { ...game, business: seen(game.business, waiting.showing) };
      continue;
    }
    game = answered(game, waiting.stop, style);
  }
  throw new Error('It never ends');
}
/** Answers whatever question waits, and leaves everything else as it is. */
export function answerOnce(game: Game, style: Style = {}): Game {
  const waiting = waitingFor(game.business);
  return waiting?.for === 'answer' ? answered(game, waiting.stop, style) : game;
}
export function answered(game: Game, stop: StopId, style: Style): Game {
  const job = benchOf(game);
  switch (stop) {
    case 'prototype':
      return take(
        game,
        decide.answerPrototype(job, 'ok') ??
          decide.answerPrototype(job, style.prototype ?? 'second') ??
          decide.answerPrototype(job, 'first'),
      );
    case 'lab':
      return take(
        game,
        decide.answerLab(
          job,
          job.project.rounds < (style.rounds ?? 1) ? 'round' : style.rush ? 'rush' : 'plan',
        ),
      );
    case 'sample':
      return take(
        game,
        decide.answerSample(job, 'ok') ?? decide.answerSample(job, style.fault ?? 'fix'),
      );
    case 'price': {
      let next = game;
      if (style.ask) next = take(next, decide.askMarket(benchOf(next)));
      if (style.price) {
        const fair = outlookOf(benchOf(next)).fair.price;
        next = take(next, decide.setPrice(benchOf(next), fair * style.price));
      }
      return take(next, decide.settlePrice(benchOf(next)));
    }
    case 'plan': {
      const campaign = style.campaign ?? 'medium';
      const plan = planOf(job);
      const likely = suitingOrder(plan, campaign);
      const units = Math.max(1000, Math.round(style.units?.(likely, job) ?? likely));
      return take(game, decide.order(job, Math.min(largestOrder(plan, campaign), units), campaign));
    }
  }
}
