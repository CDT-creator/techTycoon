import { beforeEach, describe, expect, it } from 'vitest';
import { lessonsOf, pageOf, type Product, waitingFor, weeksOf } from '../../business';
import { advance } from '../../business/advance';
import { clear, reorder } from '../../business/decide';
import { middle } from '../../business/testing/phones';
import {
  type Game,
  playThrough,
  seenNow,
  startGame,
  type Style,
  untilStop,
} from '../../business/testing/play';
import { answered } from '../../business/testing/play';
import { useGame } from '../../state/store';
import { figuresFor } from './figures';
import { ledgerOf, lineStory } from './ledger';
import { nextModel } from './next';
import { pageNow } from './page';
import {
  besideForecast,
  resultText,
  salesLead,
  sayWeek,
  spanText,
  stateText,
  weekWords,
} from './words';

/** A phone some days after its launch. */
function selling(seed: number, days: number, style: Style = {}, year = 2007): Game {
  let game = startGame(middle(year), seed);
  while (!game.business.products.length) {
    game = untilStop(game);
    const waiting = waitingFor(game.business);
    if (waiting?.for === 'answer') game = answered(game, waiting.stop, style);
  }
  let { business } = game;
  for (let i = 0; i < days; i++) {
    while (business.showing[0]) business = seenNow(business);
    business = advance(business, game.designs).business;
  }
  return { ...game, business };
}
const phoneOf = ({ business }: Game) => business.products[0]!;

/** Sales of every kind: young, sold out, with a second order, cut short, and over. */
function sales(): Game[] {
  const short = selling(3, 15, { units: () => 4000 });
  const again = reorder(short.business, phoneOf(short).design, 3000)!.business;
  const running = selling(4, 30);
  return [
    selling(1, 0),
    selling(2, 8, { price: 1.3 }),
    short,
    { ...short, business: again },
    running,
    { ...running, business: clear(running.business, phoneOf(running).design)!.business },
    selling(5, 60, { price: 0.8, rounds: 3 }, 2016),
    playThrough(middle(2007), 6, { units: () => 18_000 }),
    playThrough(middle(2012), 7, { price: 1.4, fault: 'ship', rush: true }),
  ];
}
/** Nothing a player could read has a hole in it. */
const whole = (text: string) => {
  expect(text).not.toMatch(/undefined|NaN|Infinity|null|\$\{|\s\s|\.\.|−\$0$/);
  expect(text.trim()).not.toBe('');
};

describe('what the page says', () => {
  const games = sales();

  it('has a sentence without holes for every sale there can be', () => {
    for (const { business, designs } of games) {
      const product = phoneOf({ business } as Game);
      for (const text of [stateText(product), salesLead(product, business)]) whole(text);
      if (product.closed !== null)
        for (const text of [spanText(product, business), resultText(product)]) whole(text);
      for (const week of weeksOf(product)) whole(sayWeek(weekWords(week, product, business)));
      for (const figure of figuresFor(product)) {
        const { says, lines = [], ...story } = figure.story();
        for (const text of [figure.text, figure.label, story.figure, story.about, says])
          whole(text);
        for (const line of lines) {
          whole(line.text);
          expect(line.amount).toBeGreaterThanOrEqual(0);
        }
      }
      for (const { text, cure } of lessonsOf(product, designs[0]!)) {
        whole(text);
        whole(cure);
      }
    }
  });

  it('adds up in sight, line after line', () => {
    for (const { business } of games) {
      const product = phoneOf({ business } as Game);
      const { lines, total, zero } = ledgerOf(product);
      expect(lines.reduce((sum, l) => sum + l.amount, 0)).toBe(total);
      expect(total).toBe(pageOf(product).profit);
      expect(lines[0]!.from).toBe(zero);
      lines.forEach((line, i) => {
        if (i) expect(line.from).toBe(lines[i - 1]!.to);
        expect(Math.min(line.from, line.to)).toBeGreaterThanOrEqual(0);
        expect(Math.max(line.from, line.to)).toBeLessThanOrEqual(1);
        whole(lineStory(line, product, business.opened));
        // "14,000 × $120.00" is the sum that stands beside it.
        if (line.count !== undefined && line.each !== undefined)
          expect(Math.round(line.count * line.each)).toBe(Math.abs(line.amount));
      });
    }
  });

  it('compares buyers with the forecast, and not the phones there were for them', () => {
    const soldOut = phoneOf(games[2]!);
    expect(soldOut.tally.stock).toBe(0);
    const plenty: Product = phoneOf(selling(3, 15, { units: () => 20_000 }));
    expect(besideForecast(weeksOf(soldOut))).toBeCloseTo(besideForecast(weeksOf(plenty)), 6);
  });
});

it('the page a phone was left at is shown again only where it still exists', () => {
  expect(pageNow('end', { closed: 80 })).toBe('end');
  // An older copy was opened, in which it is still on sale.
  expect(pageNow('end', { closed: null })).toBe('sales');
  expect(pageNow('money', { closed: null })).toBe('money');
});

describe('the next model', () => {
  const get = () => useGame.getState();
  beforeEach(() => {
    const { business, designs } = playThrough(middle(2007), 1);
    const company = { founder: 'Zoë', name: 'Moth', logo: 'orbit', colour: '#f2663c' } as const;
    useGame.setState({ company, business, designs, past: [], future: [] });
  });

  it('is one copy, however many lessons lead to it, until it is signed', () => {
    const [sold] = get().designs;
    const copy = nextModel(sold!.id)!;
    expect(get().designs.find((d) => d.id === copy)).toMatchObject({
      after: sold!.id,
      stage: 'draft',
    });
    expect(nextModel(sold!.id)).toBe(copy);
    expect(get().designs).toHaveLength(2);
    get().lock(copy);
    expect(nextModel(sold!.id)).not.toBe(copy);
    expect(get().designs).toHaveLength(3);
  });

  it('is a phone of today, when a year has gone by', () => {
    let { business } = get();
    while (business!.day < 400) business = advance(seenNow(business!), get().designs).business;
    useGame.setState({ business: seenNow(business!) });
    const copy = nextModel(get().designs[0]!.id);
    expect(get().designs.find((d) => d.id === copy)!.year).toBe(2008);
  });
});
