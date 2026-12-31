import { describe, expect, it } from 'vitest';
import { template } from '../design/templates';
import { waitingFor } from './advance';
import { develop, order, reorder, setPrice } from './decide';
import { creditOf, promised, spendable } from './money';
import { planOf } from './plan';
import { reorderPlan } from './sale/again';
import { signed } from './testing/phones';
import { answered, benchOf, type Game, seenNow, startGame, take, untilStop } from './testing/play';

const model = (id: string, day: `${string}-${string}`) =>
  signed({ ...template(2007, 'middle', day), aim: 'everyday' }, id);

/** To the plan of the phone on the bench. */
function toPlan(from: Game): Game {
  let game = from;
  for (let i = 0; i < 40; i++) {
    game = untilStop(game);
    const waiting = waitingFor(game.business)!;
    if (waiting.for === 'eyes') game = { ...game, business: seenNow(game.business) };
    else if (waiting.for !== 'answer' || waiting.stop === 'plan') return game;
    else game = answered(game, waiting.stop, {});
  }
  throw new Error('No plan');
}

describe('money that is promised to a campaign', () => {
  // One phone on sale, and the next one ordered with a loud campaign and nearly all the credit.
  let game = toPlan(startGame(model('model1', '01-01'), 13));
  game = take(game, order(benchOf(game), 1000, 'medium'));
  while (!game.business.products.length) game = untilStop(game);
  while (game.business.showing.length) game = { ...game, business: seenNow(game.business) };
  // For others, as the first buyers would walk past a phone they have seen already.
  const second = signed({ ...template(2007, 'top', '03-16'), aim: 'business' }, 'model2');
  const begun = develop(game.business, second)!;
  game = toPlan({ ...game, business: begun.business, designs: [...game.designs, second] });
  game = take(game, setPrice(benchOf(game), 400));
  const { unitCost, campaigns, purse } = planOf(benchOf(game));
  const { cost } = campaigns.large;
  const units = Math.floor((purse - cost - 17_000_000) / unitCost);
  game = take(game, order(benchOf(game), units, 'large'));

  it('cannot be spent on anything else until its bill has come', () => {
    const { business } = game;
    expect(cost).toBeGreaterThan(0);
    expect(promised(business)).toBe(cost);
    expect(spendable(business, 2007)).toBe(business.money.cash + creditOf(2007) - cost);
    const [product] = business.products;
    // 2,000 phones cost more than is left, though the bank would still seem to have it.
    expect(product!.closed).toBeNull();
    const answer = reorderPlan(product!, business)!.at(2000);
    expect(answer.cost).toBeLessThan(business.money.cash + creditOf(2007));
    expect(answer.refused).toMatch(/promised to the campaign/);
    expect(reorder(business, product!.design, 2000)).toBeNull();
  });

  it('is free of its promise once it is paid, and the debt stays within the credit', () => {
    let { business } = game;
    while (!business.project!.sums.campaign)
      business = untilStop({ ...game, business }, 1).business;
    expect(promised(business)).toBe(0);
    expect(business.money.cash).toBeGreaterThanOrEqual(-creditOf(2007));
  });
});
