import { describe, expect, it } from 'vitest';
import { develop, opened, type Business, type Showing, standingOf } from '../../../business';
import { playThrough, startGame, untilStop } from '../../../business/testing/play';
import type { PhoneDesign } from '../../../design/types';
import { blankPhone } from '../blank';
import { nextStep, onTheBench } from './next';

let count = 0;
const phone = (
  year: number,
  stage: PhoneDesign['stage'] = 'locked',
  day?: string,
): PhoneDesign => ({
  ...blankPhone(year, day),
  id: `p${++count}`,
  name: `Model ${count}`,
  updatedAt: count,
  stage,
});
const company = opened(2009, 1);
const ask = (
  business: Business,
  designs: PhoneDesign[],
  chosen: string | null = null,
  running = false,
) => nextStep({ business, designs, running, bench: onTheBench(designs, business, chosen) });

describe('what to do next', () => {
  it('begins with a first phone', () => {
    expect(ask(company, [])).toEqual({ do: 'draw', first: true });
  });

  it('goes on with the phone under the lamp, whatever it needs', () => {
    const cases: [PhoneDesign, string, object][] = [
      [phone(2009, 'draft'), 'draft', { do: 'carryOn' }],
      [phone(2009, 'locked', '01-01'), 'signed', { do: 'develop' }],
      [phone(2007), 'older', { do: 'bringUp' }],
      [phone(2019), 'concept', { do: 'draw', first: false }],
    ];
    for (const [design, standing, step] of cases) {
      expect(standingOf(design, company)).toBe(standing);
      expect(ask(company, [design]), standing).toMatchObject(step);
    }
  });

  it('lets time pass while a phone is in development, and only watches once it does', () => {
    const design = phone(2009, 'locked', '01-01');
    const { business } = develop(company, design)!;
    expect(ask(business, [design])).toMatchObject({ do: 'run', design });
    expect(ask(business, [design], null, true)).toMatchObject({ do: 'watch', design });
  });

  it('does not offer a second bench', () => {
    const [first, second] = [phone(2009, 'locked', '01-01'), phone(2009, 'locked', '01-01')];
    const { business } = develop(company, first)!;
    expect(ask(business, [first, second], second.id)).toMatchObject({ do: 'run', design: first });
  });

  it('answers a question before anything else, whatever lies on the bench', () => {
    const [design, draft] = [phone(2009, 'locked', '01-01'), phone(2009, 'draft')];
    const { business } = untilStop(startGame(design));
    const step = { do: 'answer', stop: 'prototype', design: { id: design.id } };
    expect(ask(business, [design, draft], draft.id)).toMatchObject(step);
  });

  it('looks at everything that has to be seen', () => {
    const shown: Showing[] = [
      { kind: 'launch', design: 'a' },
      { kind: 'closed', design: 'a' },
      { kind: 'year', year: 2010 },
      { kind: 'first', part: 'lenses/peri8' },
    ];
    for (const showing of shown)
      expect(ask({ ...company, showing: [showing] }, [])).toEqual({
        do: 'look',
        showing,
        name: '',
      });
  });

  it('knows the way back when the money is gone', () => {
    const money = { ...company.money, cash: -9_000_000_00 };
    expect(ask({ ...company, money }, [phone(2009, 'draft')])).toEqual({ do: 'goBack' });
  });

  it('thinks of a second order when the shops are empty, and only while the clock stands still', () => {
    const game = playThrough(phone(2009, 'locked', '01-01'), 3, { units: () => 1000 });
    const [product] = game.business.products;
    const { tally } = product!;
    const out = {
      ...product!,
      closed: null,
      launched: 100,
      tally: { ...tally, stock: 0, weeks: [1000] },
    };
    const business = { ...company, day: 107, products: [out] };
    expect(ask(business, game.designs)).toMatchObject({ do: 'restock' });
    expect(ask(business, game.designs, null, true)).toEqual({ do: 'draw', first: false });
  });

  it('goes on with another phone when the one under the lamp has nowhere to go', () => {
    const [draft, concept] = [phone(2009, 'draft'), phone(2019)];
    expect(ask(company, [draft, concept], concept.id)).toMatchObject({
      do: 'carryOn',
      design: draft,
    });
  });

  it('puts what can be worked on under the lamp', () => {
    const [draft, concept, later] = [phone(2009, 'draft'), phone(2019), phone(2020)];
    expect(onTheBench([concept, later, draft], company, null)).toBe(draft);
    expect(onTheBench([concept, later], company, null)).toBe(later);
    expect(onTheBench([concept, later, draft], company, concept.id)).toBe(concept);
    expect(onTheBench([], company, 'gone')).toBeUndefined();
  });
});
