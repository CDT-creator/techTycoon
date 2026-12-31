import { describe, expect, it } from 'vitest';
import { template } from '../../design/templates';
import { clear, reorder } from '../decide';
import { totalOf } from '../money';
import { opened } from '../open';
import { planOf } from '../plan';
import { dice, middle, pick, signed } from '../testing/phones';
import { anyLuck, comesOut } from '../testing/launched';
import { advance } from '../advance';
import { answered, benchOf, playThrough, seenNow, startGame, untilStop } from '../testing/play';
import type { Business, Product } from '../types';
import { lessonsOf } from './lessons';

const stockOf = (product: Product, design = middle()) =>
  lessonsOf(product, design).find((l) => l.id === 'stock')?.cure;

/** The same sale with something ordered after its first week, to its end. */
function withSecond(units: number) {
  const design = middle();
  let game = startGame(design, 1);
  while (!game.business.products.length) {
    game = untilStop(game);
    const { project } = game.business;
    if (project?.waits) game = answered(game, project.waits, { units: () => 4000 });
  }
  let { business } = game;
  const live = (days: number) => {
    for (let i = 0; i < days; i++) {
      while (business.showing.length) business = seenNow(business);
      business = advance(business, game.designs).business;
    }
  };
  live(7);
  if (units) business = reorder(business, design.id, units)!.business;
  while (business.products[0]!.closed === null) live(1);
  return business.products[0]!;
}

describe('what a sale teaches about the order', () => {
  it('advises a second order only where one would have paid, and says what it brings to the cent', () => {
    const short = withSecond(0);
    const cure = stockOf(short)!;
    const [, units, gain] = /A second order of ([\d,]+), .* brought \$([\d,]+) more/.exec(cure)!;
    const number = (text: string) => Number(text.replaceAll(',', ''));
    const better = withSecond(number(units!));
    const really = (totalOf(better.sums) - totalOf(short.sums)) / 100;
    expect(Math.abs(really - number(gain!))).toBeLessThanOrEqual(1);
  });

  it('knows of the second order that was placed', () => {
    expect(stockOf(withSecond(2000))).toMatch(/^The second order was there in week \d+\./);
  });

  it('calls no order smaller than the smallest, and never speaks of nothing', () => {
    const roll = dice(77);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const year = pick([2007, 2012, 2017, 2023], roll);
      const klass = pick(['entry', 'middle', 'top'] as const, roll);
      const design = signed({ ...template(year, klass), aim: 'everyday' }, `p${i}`);
      let business: Business = comesOut(opened(year, i), design, anyLuck(roll));
      const [product] = business.products;
      const made = pick([1000, 1000, product!.made, product!.made * 3], roll);
      const tally = { ...product!.tally, stock: made };
      const order = { ...product!.order, units: made };
      business = { ...business, showing: [], products: [{ ...product!, made, order, tally }] };
      while (business.products[0]!.closed === null) {
        while (business.showing.length) business = seenNow(business);
        business = advance(business, [design]).business;
        if (roll() < 0.002) business = clear(business, design.id)?.business ?? business;
      }
      for (const { id, text, cure } of lessonsOf(business.products[0]!, design)) {
        expect(`${text} ${cure}`).not.toMatch(/\$0\b|\b0 more|week 0|NaN|undefined/);
        if (made === 1000) expect(cure).not.toMatch(/smaller order/);
        seen.add(`${id} ${cure.replace(/[\d,.]+/g, '#')}`);
      }
    }
    // Both kinds of advice were given to somebody.
    const said = [...seen].join('\n');
    expect(said).toMatch(/would have cost more than it brought/);
    expect(said).toMatch(/The factory makes no fewer than/);
  });
});

it('does not tell somebody who had tested the phone to test it', () => {
  const [product] = playThrough(middle(), 3).business.products;
  const lied = (proof: 'guess' | 'untrue'): Product => ({
    ...product!,
    hurt: { after: 2, keep: 0.4, fades: 0.94, back: 300, mended: 0, fans: 300 },
    claims: {
      printed: [{ kind: 'fall', value: 2.3, proof }],
      gain: 0.1,
      repeated: null,
      doubted: { kind: 'fall', week: 2, reply: 'insist' },
    },
  });
  const cure = (proof: 'guess' | 'untrue') =>
    lessonsOf(lied(proof), middle()).find((l) => l.id === 'claim')!.cure;
  expect(cure('untrue')).toMatch(/^You had seen it do less/);
  expect(cure('untrue')).not.toMatch(/prototype/);
  expect(cure('guess')).toMatch(/prototype on the rig/);
});

it('a campaign that adds nothing says why', () => {
  const design = middle();
  let game = untilStop(startGame(design, 1));
  while (game.business.project!.waits !== 'plan')
    game = untilStop(answered(game, game.business.project!.waits!, {}));
  const plain = planOf(benchOf(game)).campaigns;
  expect(plain.none.idle).toBeNull();
  expect(plain.medium.adds).toBeGreaterThan(0);
  expect(plain.medium.idle).toBeNull();
  // So many fans that no maker reaches more people of a group.
  const loved = { ...game, business: { ...game.business, fans: 100_000_000 } };
  const { medium } = planOf(benchOf(loved)).campaigns;
  expect(medium.adds).toBe(0);
  expect(medium.idle).toMatch(/one maker can ever reach/);
});
