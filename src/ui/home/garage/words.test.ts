import { describe, expect, it } from 'vitest';
import { type Business, develop, jobOf, opened, standingOf } from '../../../business';
import { answered, playThrough, startGame, untilStop } from '../../../business/testing/play';
import type { PhoneDesign } from '../../../design/types';
import { stateText } from '../../product/words';
import { answersOf } from './answers';
import { blankPhone } from '../blank';
import { nextStep, onTheBench } from './next';
import { stateOf, storyOf, waitText, wordsFor } from './words';

const phone = (year: number, day?: string): PhoneDesign => ({
  ...blankPhone(year, day),
  id: `p${year}${day}`,
  name: 'Kite',
  stage: 'locked',
});
const main = (business: Business, designs: PhoneDesign[], running = false) => {
  const bench = onTheBench(designs, business, null);
  return wordsFor(nextStep({ business, designs, bench, running, copies: [] }), business);
};

describe('the large button', () => {
  it('has short words for every stop on the way, and for time that has to pass', () => {
    let game = startGame(phone(2007, '01-01'));
    expect(main(game.business, game.designs)).toEqual({
      small: 'Prototype in 10 days',
      large: 'Let the days pass',
    });
    expect(main(game.business, game.designs, true).large).toBe('Prototype in 10 days');
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      game = untilStop(game);
      const { large, small } = main(game.business, game.designs);
      expect(large.length + small.length).toBeLessThan(52);
      seen.push(large);
      const waits = game.business.project?.waits;
      if (waits) game = answered(game, waits, {});
    }
    expect(seen).toEqual([
      'See the prototype',
      'Read the lab sheet',
      'Open the sample',
      'Set the price',
      'Order the phones',
      'Kite is out',
    ]);
  });
});

describe('what a phone is to the company', () => {
  it('has a word for the shelf and a line for the bench, wherever it stands', () => {
    const company = opened(2009, 1);
    const today = phone(2009, '01-01');
    const sold = playThrough(today, 1);
    const cases: [Business, PhoneDesign, string, RegExp][] = [
      [company, { ...today, stage: 'draft' }, 'draft', /^2009, draft$/],
      [
        company,
        { ...phone(2019), stage: 'draft' },
        'concept 2019',
        /^waits for “.+” and \d+ more$/,
      ],
      [company, today, 'signed', /^2009, signed$/],
      [company, phone(2007), 'signed 2007', /^signed in 2007$/],
      [company, phone(2019), 'concept 2019', /^waits for “.+” and \d+ more$/],
      [develop(company, today)!.business, today, 'in development', /^out on 2 March$/],
      [sold.business, sold.designs[0]!, 'sold', /^[\d,]+ sold$/],
    ];
    for (const [business, design, word, line] of cases) {
      expect(stateOf(design, business), standingOf(design, business)).toBe(word);
      expect(storyOf(design, business)).toMatch(line);
    }
  });

  it('counts the weeks of a sale as its own page does', () => {
    const { business, designs } = playThrough(phone(2007, '01-01'), 1);
    const [product] = business.products;
    for (const done of [1, 3, 15]) {
      const weeks = Array.from({ length: done }, () => 10);
      const selling = { ...product!, closed: null, tally: { ...product!.tally, weeks } };
      const now = { ...business, products: [selling] };
      expect(storyOf(designs[0]!, now).toLowerCase()).toBe(
        `on sale, ${stateText(selling).toLowerCase()}`,
      );
    }
  });

  it('names what a concept waits for', () => {
    expect(waitText([])).toBe('');
    expect(waitText(['Pump'])).toBe('waits for “Pump”');
    expect(waitText(['Pump', 'Port', 'Pen'])).toBe('waits for “Pump” and 2 more');
  });
});

describe('answers so far', () => {
  it('tells what was decided at each stop', () => {
    let game = untilStop(startGame(phone(2007, '01-01')));
    while (game.business.project?.waits && game.business.project.waits !== 'plan')
      game = untilStop(answered(game, game.business.project.waits, {}));
    const job = jobOf(game.business, game.designs)!;
    const diary = [
      {
        at: 1,
        key: `prototype:${job.design.id}`,
        text: 'Settled the prototype of Kite: a body of 13 mm',
      },
    ];
    expect(answersOf(job, diary)).toMatchObject({
      prototype: 'A body of 13 mm',
      lab: expect.stringMatching(/^1 round, \d+ bugs mended$/),
      sample: expect.stringMatching(/.+/),
      price: expect.stringMatching(/^The fair price, for /),
      plan: '',
    });
    expect(answersOf(job, []).prototype).toBe('It works as it was drawn');
  });
});
