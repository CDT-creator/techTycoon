import { describe, expect, it } from 'vitest';
import { template } from '../../../design/templates';
import { advance, waitingFor } from '../../advance';
import { clear, order } from '../../decide';
import { totalOf } from '../../money';
import { playOut } from '../../sale/week';
import { signed } from '../../testing/phones';
import {
  answered,
  benchOf,
  type Game,
  seenNow,
  startGame,
  take,
  untilStop,
} from '../../testing/play';
import type { Business, Product } from '../../types';
import type { Reply } from '../types';
import { replyTo } from '.';

/** The first model of the reviewer, with a fall of 2.3 m on its box, on the day somebody doubts it. */
function doubted(units = 5700): Game {
  const plain = signed({ ...template(2007, 'middle', '01-01'), aim: 'everyday' }, 'model1');
  const claims = [{ kind: 'fall' as const, value: 2.3 }];
  let game = startGame({ ...plain, box: { ...plain.box, claims } }, 3);
  for (let i = 0; i < 40; i++) {
    game = untilStop(game);
    const waiting = waitingFor(game.business)!;
    if (waiting.for === 'eyes' && waiting.showing.kind === 'claim') return game;
    if (waiting.for === 'eyes') game = { ...game, business: seenNow(game.business) };
    else if (waiting.for === 'answer' && waiting.stop === 'plan')
      game = take(game, order(benchOf(game), units, 'medium'));
    else if (waiting.for === 'answer') game = answered(game, waiting.stop, {});
  }
  throw new Error('Nobody doubts it');
}
const lastOf = ({ products }: Business): Product => products.at(-1)!;
const answeredWith = (game: Game, reply: Reply) =>
  seenNow(replyTo(game.business, game.designs[0]!, reply)!.business);
function toTheEnd(game: Game, from: Business): Business {
  let business = from;
  while (lastOf(business).closed === null) {
    while (business.showing.length) business = seenNow(business);
    business = advance(business, game.designs).business;
  }
  return business;
}

describe('what a doubt costs among those who have the phone', () => {
  const game = doubted();
  for (const reply of ['own', 'silent', 'insist'] as const)
    it(`is settled on the day of the answer: ${reply}`, () => {
      const business = answeredWith(game, reply);
      const [before, after] = [lastOf(game.business), lastOf(business)];
      const { hurt } = after;
      expect(hurt!.back).toBeGreaterThan(0);
      expect(after.tally.returned).toBe(before.tally.returned + hurt!.back);
      expect(after.tally.repaired).toBe(before.tally.repaired + hurt!.mended);
      expect(business.fans).toBe(Math.max(0, game.business.fans - hurt!.fans));
      // The books of the phone and those of the company tell of the same money.
      const paid = totalOf(after.sums) - totalOf(before.sums);
      expect(business.money.cash - game.business.money.cash).toBe(paid);

      // Ending the sale the same evening saves none of it.
      const cleared = lastOf(clear(business, after.design)!.business);
      expect(cleared.tally.returned).toBeGreaterThanOrEqual(hurt!.back);
      expect(cleared.sums.returns).toBeLessThan(0);
    });

  it('is paid for once, however the sale goes on', () => {
    const game = doubted();
    const business = answeredWith(game, 'insist');
    const last = lastOf(toTheEnd(game, business));
    // As if the whole sale had been counted at its last week.
    const { hurt, score } = last;
    const quiet = playOut(
      { ...last, hurt: { ...hurt!, back: 0, mended: 0, fans: 0 } },
      {
        ...lastOf(game.business).tally,
      },
    );
    expect(score).toBeGreaterThan(6);
    expect(last.tally.returned).toBe(hurt!.back);
    expect(last.tally.fans).toBe(quiet.fans - hurt!.fans);
  });
});
