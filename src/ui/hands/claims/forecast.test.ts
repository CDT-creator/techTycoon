import { expect, it } from 'vitest';
import { planOf, waitingFor } from '../../../business';
import { middle } from '../../../business/testing/phones';
import { answerOnce, benchOf, startGame, untilStop } from '../../../business/testing/play';
import { crowds } from '../../project/market/say';
import { forecastOf } from './forecast';

it('is the forecast of the launch plan, whatever price was set', () => {
  for (const price of [1, 1.5]) {
    const phone = middle(2007);
    const claims = [{ kind: 'fall' as const, value: 1.4 }];
    let game = untilStop(startGame({ ...phone, box: { ...phone.box, claims } }, 3));
    const stop = () => {
      const waiting = waitingFor(game.business);
      return waiting?.for === 'answer' ? waiting.stop : null;
    };
    while (stop() !== 'plan') game = untilStop(answerOnce(game, { price }));
    const job = benchOf(game);
    const plan = planOf(job);
    for (const loud of ['none', 'small', 'medium', 'large'] as const) {
      const told = forecastOf(job, loud);
      expect(told.phones).toBe(crowds(plan.campaigns[loud].phones));
      expect(told.at).toContain(`$${plan.price} `);
    }
    expect(forecastOf(job, null).phones).toBe(forecastOf(job, 'medium').phones);
  }
});
