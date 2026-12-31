/**
 * Three people who play for years, for the tests that ask how hard the game is. All of them see only what
 * the screens show: the functions a stop asks, never what is hidden behind them.
 */
import { type Klass, template } from '../../design/templates';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { advance, seen, waitingFor } from '../advance';
import { shelvesToday, today, yearToday } from '../calendar';
import * as decide from '../decide';
import { levelIn } from '../level';
import { totalOf } from '../money';
import { opened } from '../open';
import { reorderPlan } from '../sale/again';
import { aheadOf } from '../sale/ahead';
import { mayDevelop } from '../standing';
import type { Business, Cents, StopId } from '../types';
import { signed } from './phones';
import { answered, type Game, take } from './play';

export interface Player {
  name: string;
  /** The phone it puts on the empty bench, or null to wait a day. */
  next(game: Game): PhoneDesign | null;
  answer(game: Game, stop: StopId): Game;
  /** Whether it looks at its sales every week and orders more where that pays. */
  restocks?: boolean;
}

/** What became of a company. */
export interface Life {
  /** The bank gave no more. */
  stuck: boolean;
  /** The first day on which it owed the bank money, or null. */
  owedOn: number | null;
  /** What every phone whose sale is over came to, in cents of the first year. */
  profits: Cents[];
  /** What the company is worth on each 1 January, in cents of 2007: cash, and what its phones will still bring. */
  worth: Cents[];
  game: Game;
}

const worthOf = ({ money, products, project }: Business): Cents =>
  money.cash +
  products.filter((p) => p.closed === null).reduce((sum, p) => sum + aheadOf(p).earned, 0) +
  (project ? -totalOf(project.sums) : 0);

export function live(player: Player, year: number, seed: number, years: number): Life {
  let game: Game = { business: opened(year, seed), designs: [], happenings: [] };
  let owedOn: number | null = null;
  const real = () => worthOf(game.business) / levelIn(yearToday(game.business));
  const worth = [real()];
  const end = (stuck: boolean): Life => ({
    stuck,
    owedOn,
    worth,
    game,
    profits: game.business.products
      .filter((p) => p.closed !== null)
      .map((p) => totalOf(p.sums) / levelIn(p.year)),
  });
  for (let turn = 0; turn < 40_000 && worth.length <= years; turn++) {
    const { business, designs } = game;
    const waiting = waitingFor(business);
    if (waiting?.for === 'money') return end(true);
    if (waiting?.for === 'eyes') {
      game = { ...game, business: seen(business, waiting.showing) };
      continue;
    }
    if (waiting) {
      game = player.answer(game, waiting.stop);
      continue;
    }
    const design = business.project ? null : player.next(game);
    if (design && mayDevelop(design, business).ok) {
      const begun = decide.develop(business, design)!;
      game = { ...game, business: begun.business, designs: [...designs, begun.design ?? design] };
      continue;
    }
    const day = advance(player.restocks ? restocked(business) : business, designs);
    game = { ...game, business: day.business };
    if (owedOn === null && day.business.money.cash < 0) owedOn = day.business.day;
    if (today(day.business).year > today(business).year) worth.push(real());
  }
  return end(false);
}

/** A second order wherever the page of a phone says that it brings something. */
function restocked(business: Business): Business {
  for (const product of business.products) {
    const plan = product.tally.weeks.length > 0 && reorderPlan(product, business);
    const answer = plan && plan.at(Math.min(plan.suits, plan.most));
    if (answer && !answer.refused && answer.gain > answer.cost * 0.05)
      return decide.reorder(business, product.design, answer.units)?.business ?? business;
  }
  return business;
}

const drawn = ({ business }: Game, klass: Klass, aim: BuyerId): PhoneDesign => {
  const { year, day } = shelvesToday(business);
  return signed({ ...template(year, klass, day), aim }, `m${business.day}`);
};

/** Shelves what cannot be ordered: there is no money for a thousand phones. */
export const orShelve = (game: Game, order: () => Game): Game => {
  try {
    return order();
  } catch {
    return take(game, decide.shelve(game.business));
  }
};

/** Takes the ordinary phone of the day and whatever each screen has ready: the first answer, the fair price. */
export const accepting: Player = {
  name: 'accepts everything',
  next: (game) => drawn(game, 'middle', 'everyday'),
  answer: (game, stop) =>
    orShelve(game, () => answered(game, stop, { prototype: 'first', fault: 'fix' })),
};

/** Wants everything at once: the dearest phone for anybody, in a rush, loudly, dear, and too many. */
export const careless: Player = {
  name: 'careless',
  next: (game) =>
    drawn(game, 'top', (['everyday', 'business', 'students'] as const)[game.designs.length % 3]!),
  answer: (game, stop) =>
    orShelve(game, () =>
      answered(game, stop, {
        prototype: 'pay',
        rush: true,
        fault: 'ship',
        price: 1.2,
        campaign: 'large',
        units: (middle) => middle * 1.4,
      }),
    ),
};
