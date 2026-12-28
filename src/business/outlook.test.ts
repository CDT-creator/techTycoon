import { describe, expect, it } from 'vitest';
import type { BuyerId } from '../design/types';
import { waitingFor } from './advance';
import { askMarket } from './decide';
import { askingOf, outlookOf } from './outlook';
import { middle } from './testing/phones';
import { answered, benchOf, startGame, untilStop } from './testing/play';
import type { Job } from './types';

function atThePrice(seed: number, aim: BuyerId): Job {
  let game = startGame({ ...middle(2007), aim }, seed);
  for (;;) {
    game = untilStop(game);
    const waiting = waitingFor(game.business);
    if (waiting?.for !== 'answer') throw new Error('It never came to its price');
    if (waiting.stop === 'price') return benchOf(game);
    game = answered(game, waiting.stop, {});
  }
}
/** The forecast without what the buyers say, and with it. */
function stretches(job: Job) {
  const { before, after } = askingOf(job);
  const { price } = before.fair;
  return {
    wide: before.phones(price, 'none'),
    narrow: after.phones(price, 'none'),
    now: outlookOf(job).phones(price, 'none'),
  };
}

describe('asking buyers', () => {
  it('says beforehand how narrow the forecast gets, and not where', () => {
    const { wide, narrow, now } = stretches(atThePrice(3, 'everyday'));
    expect(wide).toEqual(now);
    expect(narrow.middle).toBe(wide.middle);
    expect(narrow.low).toBeGreaterThan(wide.low);
    expect(narrow.high).toBeLessThan(wide.high);
  });

  it('then has the answer, which lies inside what was possible', () => {
    for (const aim of ['everyday', 'business', 'power'] as const)
      for (let seed = 1; seed <= 12; seed++) {
        const job = atThePrice(seed, aim);
        const { business } = askMarket(job)!;
        const { wide, narrow, now } = stretches({ ...job, business, project: business.project! });
        expect(narrow).toEqual(now);
        expect(narrow.low).toBeGreaterThanOrEqual(wide.low);
        expect(narrow.high).toBeLessThanOrEqual(wide.high);
        expect(narrow.high - narrow.low).toBeLessThan(wide.high - wide.low);
      }
  });
});
