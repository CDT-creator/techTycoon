/** The third player: reads every screen, compares, and takes what looks best on it. */
import { klasses, template } from '../../design/templates';
import { buyers } from '../../design/buyers';
import { fitFor } from '../../design/suits';
import type { PhoneDesign } from '../../design/types';
import { stopsOf } from '../../design/worked';
import { shelvesToday, yearToday } from '../calendar';
import * as decide from '../decide';
import { luck } from '../luck';
import { priceOf } from '../level';
import { spendable, totalOf } from '../money';
import { campaigns, LEAST_ORDER, largestOrder, orderAt, planOf, suitingOrder } from '../plan';
import { answersFor, groupCards, priceDial } from '../price/answers';
import { outlookOf } from '../outlook';
import type { Cents, Job, Range, StopId } from '../types';
import { labSheetOf } from '../work/lab';
import { prototypeOf } from '../work/prototype';
import { sampleOf } from '../work/sample';
import { signed } from './phones';
import { benchOf, type Game, take } from './play';
import type { Player } from './players';
import { cureFor } from '../verdict/cures';

const most = <T>(list: readonly T[], worth: (item: T) => number): T =>
  list.reduce((a, b) => (worth(b) > worth(a) ? b : a));
/** What a day late, and a point of the score, do to the phones that are sold, as the screens tell it. */
const DAY = 0.008;
const POINT = 0.35;

/** The phone with the cures that the sheet offers for its three weakest scores, one after another. */
function improved(design: PhoneDesign): PhoneDesign {
  const weak = fitFor(design, design.aim).lines.toSorted((a, b) => a.effect - b.effect);
  return weak.slice(0, 3).reduce((phone, { score, effect }) => {
    const cure = effect < 0 ? cureFor(phone, design.aim, score) : null;
    return cure ? cure.change(phone) : phone;
  }, design);
}

/** What a phone would bring if it went on the bench today, by all that the screens have told so far. */
function promise(design: PhoneDesign, { business, designs }: Game): Cents {
  const begun = decide.develop(business, design);
  const job = begun && decide.jobOf(begun.business, [...designs, begun.design ?? design]);
  if (!job) return -Infinity;
  const outlook = outlookOf(job);
  const { profit } = answersFor(job, outlook, 'none')(outlook.fair.price);
  const looksAfterIt = 24 * priceOf('hire', design.year);
  return (profit.middle - looksAfterIt) / (job.project.stops.launch - business.day);
}

/** The best of the three classes for each of the five groups, as they come and improved. */
function chosen(game: Game): PhoneDesign | null {
  const { year, day } = shelvesToday(game.business);
  const id = `t${game.designs.length}`;
  const all = klasses.flatMap((klass) =>
    buyers.map(({ id: aim }) => signed({ ...template(year, klass, day), aim }, id)),
  );
  const worth = new Map(all.map((d) => [d, promise(d, game)]));
  const few = all.toSorted((a, b) => worth.get(b)! - worth.get(a)!).slice(0, 4);
  const better = few.map(improved).filter((d) => !stopsOf(d).length);
  const good = [...few, ...better].toSorted(
    (a, b) => (worth.get(b) ?? promise(b, game)) - (worth.get(a) ?? promise(a, game)),
  );
  // Nobody builds the same bestseller for ever: one of the four that look best, as the mood takes it.
  const pick = good[Math.floor(luck(game.business.seed, 'mood', game.designs.length) * 4)]!;
  return (worth.get(pick) ?? promise(pick, game)) > 0 ? pick : null;
}

/** What the phones of the forecast bring, at the fair price. */
function sale(job: Job): Cents {
  const outlook = outlookOf(job);
  const { margin, phones } = answersFor(job, outlook, 'none')(outlook.fair.price);
  return Math.max(0, margin * phones.middle);
}
/** Points of Fit that a change of the phone costs. */
const fitLost = ({ design }: Job, after: PhoneDesign) =>
  fitFor(design, design.aim).exact - fitFor(after, design.aim).exact;

function answer(game: Game, stop: StopId): Game {
  const job = benchOf(game);
  const { business } = job;
  const purse = spendable(business, yearToday(business));
  /** What an answer costs in the end: its bill, its days, and what the phone loses by it. */
  const priceOf = (money: Cents, days: number, points: number) =>
    money > purse ? Infinity : money + sale(job) * (days * DAY + points * POINT);
  switch (stop) {
    case 'prototype': {
      const { ways } = prototypeOf(job);
      if (!ways.length) return take(game, decide.answerPrototype(job, 'ok'));
      const best = most(ways, (w) => -priceOf(w.money, w.days, fitLost(job, w.design)));
      return take(game, decide.answerPrototype(job, best.id));
    }
    case 'lab': {
      const each = answersFor(job)(outlookOf(job).fair.price).margin;
      const { choices } = labSheetOf(job);
      const best = most(
        choices.filter((c) => c.money <= purse),
        (c) => c.phones.middle * each - c.money,
      );
      return take(game, decide.answerLab(job, best.id));
    }
    case 'sample': {
      const { answers } = sampleOf(job);
      if (!answers.length) return take(game, decide.answerSample(job, 'ok'));
      const best = most(
        answers,
        (a) => -priceOf(a.money, a.days, fitLost(job, a.design) - a.points),
      );
      return take(game, decide.answerSample(job, best.id));
    }
    case 'price':
      return priced(game);
    case 'plan':
      return ordered(game);
  }
}

/** Asks where the forecast is wide and much hangs on it, then goes to the price that brings most. */
function priced(game: Game): Game {
  let next = game;
  const card = most(groupCards(benchOf(game)), (c) => c.atFair.profit.middle);
  if (card.id !== benchOf(game).design.aim) next = take(next, decide.aimAt(benchOf(next), card.id));
  const asked = decide.askMarket(benchOf(next));
  const { phones, profit } = card.atFair;
  const wide = (phones.high - phones.low) / Math.max(1, phones.middle);
  const cost = asked
    ? totalOf(benchOf(next).project.sums) - totalOf(asked.business.project!.sums)
    : 0;
  if (asked && wide > 0.3 && cost < Math.abs(profit.high - profit.low) * 0.05)
    next = take(next, asked);
  const job = benchOf(next);
  const outlook = outlookOf(job);
  const answers = answersFor(job, outlook);
  const { min, max } = priceDial(outlook.fair.price);
  const prices = Array.from({ length: 41 }, (_, i) => Math.round(min + ((max - min) * i) / 40));
  const best = most([outlook.fair.price, ...prices], (p) => answers(p).profit.middle);
  next = take(next, decide.setPrice(job, best));
  return take(next, decide.settlePrice(benchOf(next)));
}

/** The campaign that brings most, and as many phones as do best whichever way it goes. */
function ordered(game: Game): Game {
  const job = benchOf(game);
  const plan = planOf(job);
  const loud = most(campaigns, (id) => plan.campaigns[id].margin - plan.campaigns[id].cost);
  const likely = suitingOrder(plan, loud);
  const largest = largestOrder(plan, loud);
  const sizes = Array.from({ length: 18 }, (_, i) => Math.round(likely * (0.4 + i * 0.05)))
    .map((n) => Math.max(LEAST_ORDER, Math.min(n, largest)))
    .filter((n) => n <= largest);
  const mean = (units: number) => {
    const { ends } = orderAt(plan, units, loud);
    const all = (['low', 'middle', 'high'] as (keyof Range)[]).map((at) => ends[at].profit);
    return all.reduce((sum, p) => sum + p, 0) / 3;
  };
  const best = sizes.length ? most(sizes, mean) : 0;
  // Where every order loses more than has been spent, giving up is the cheaper way out.
  if (!best || mean(best) < -plan.spent) return take(game, decide.shelve(game.business));
  return take(game, decide.order(job, best, loud));
}

export const thoughtful: Player = {
  name: 'thoughtful',
  next: chosen,
  answer,
  restocks: true,
};
