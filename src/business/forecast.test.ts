import { describe, expect, it } from 'vitest';
import { template } from '../design/templates';
import { waitingFor } from './advance';
import { bugsIn, chancesOf } from './bugs';
import { answerSample, order, setPrice } from './decide';
import { totalOf } from './money';
import { outlookOf } from './outlook';
import { orderAt, planOf } from './plan';
import { answersFor } from './price/answers';
import { weeksOf } from './sale/ahead';
import { signed } from './testing/phones';
import {
  answered,
  benchOf,
  type Game,
  playThrough,
  seenNow,
  startGame,
  take,
  untilStop,
} from './testing/play';
import type { StopId } from './types';

function toStop(from: Game, stop: StopId, style = {}): Game {
  let game = from;
  for (let i = 0; i < 20; i++) {
    game = untilStop(game);
    const waiting = waitingFor(game.business)!;
    if (waiting.for !== 'answer' || waiting.stop === stop) return game;
    game = answered(game, waiting.stop, style);
  }
  throw new Error(`Never at ${stop}`);
}
function toEnd(from: Game) {
  let game = untilStop(from);
  while (game.business.products[0]!.closed === null)
    game = untilStop({ ...game, business: seenNow(game.business) });
  return game.business.products[0]!;
}

describe('the forecast', () => {
  it('counts the repairs of the bugs that belong to each end of it', () => {
    const top = signed({ ...template(2018, 'top', '01-01'), aim: 'everyday' }, 'model1');
    let game = toStop(startGame(top, 4), 'price');
    const { reliability } = outlookOf(benchOf(game));
    expect(reliability.low).toBeLessThan(reliability.middle);
    expect(reliability.high).toBeGreaterThan(reliability.middle);
    game = take(game, setPrice(benchOf(game), 493));
    game = toStop(answered(game, 'price', {}), 'plan');
    const plan = planOf(benchOf(game));
    const answer = orderAt(plan, 9700, 'large');
    const product = toEnd(take(game, order(benchOf(game), 9700, 'large')));
    // This launch goes as badly as the forecast allows, and the low case says so to the cent.
    expect(product.demand).toBe(outlookOf(benchOf(game)).demand(493, 'large').low);
    expect(product.reliability).toBe(reliability.low);
    expect(totalOf(product.sums)).toBe(answer.ends.low.profit);
    expect(answer.ends.low.profit).toBeLessThan(0);
  });

  it('says from where on an order earns, with storage and repairs counted in', () => {
    const model = signed({ ...template(2007, 'middle', '01-01'), aim: 'everyday' }, 'model1');
    const game = toStop(startGame(model, 3), 'plan');
    const plan = planOf(benchOf(game));
    const small = orderAt(plan, 2050, 'none');
    expect(small.payback).toBeLessThan(2050);
    expect(small.ends.middle.profit).toBeLessThan(0);
    expect(small.evenAt).toBeNull();
    const enough = orderAt(plan, 4000, 'none');
    expect(enough.ends.middle.profit).toBeGreaterThan(0);
    expect(enough.evenAt!).toBeGreaterThan(enough.payback!);
    expect(enough.evenAt!).toBeLessThan(4000);
    const price = answersFor(benchOf(game))(240);
    expect(price.evenAt!).toBeGreaterThan(price.breakEven!);
  });

  it('spreads the longer life of a good phone over all of its weeks', () => {
    // A phone that is forecast to be worth eight points and more, and one below that.
    for (const klass of ['top', 'middle'] as const) {
      const design = signed({ ...template(2007, klass, '01-01'), aim: 'power' }, 'p');
      const [product] = playThrough(design, 7932).business.products;
      const { phones, score } = product!.order;
      const good = { ...product!, order: { ...product!.order, score: { ...score, middle: 8.4 } } };
      const plain = { ...product!, order: { ...product!.order, score: { ...score, middle: 7 } } };
      const sum = (p: typeof good, weeks: number) =>
        weeksOf({ ...p, score: weeks === 24 ? 8.4 : 7 }).reduce(
          (total, w) => total + w.forecast.middle,
          0,
        );
      expect(sum(good, 24)).toBeCloseTo(phones.middle, 3);
      expect(sum(plain, 16)).toBeCloseTo(phones.middle, 3);
    }
  });
});

it('a factory that changes the phone takes the bugs of the old part out of it', () => {
  const plain = template(2007, 'middle', '01-01');
  const ball = signed(
    { ...plain, aim: 'everyday', front: { ...plain.front, button: 'trackball' } },
    'model1',
  );
  const game = toStop(startGame(ball, 7), 'sample');
  const job = benchOf(game);
  const { bugs } = job.project;
  expect(job.project.fault!.answer).toBe('open');
  expect([...bugs.open, ...bugs.hidden]).toContain('ballRolls');
  const next = benchOf(take(game, answerSample(job, 'change')));
  expect(next.design.front.button).not.toBe('trackball');
  const { open, hidden, guess, mended } = next.project.bugs;
  const possible = chancesOf(next.design).map(({ id }) => id);
  for (const { id } of bugsIn([...open, ...hidden], next.design)) expect(possible).toContain(id);
  expect(hidden).toHaveLength(bugs.hidden.length - 1);
  expect(hidden.length).toBeGreaterThanOrEqual(guess.low);
  expect(hidden.length).toBeLessThanOrEqual(guess.high);
  expect(guess.middle).toBe(bugs.guess.middle - 1);
  // Nobody has mended it. It is just not there any more.
  expect(mended).toBe(bugs.mended);
});
