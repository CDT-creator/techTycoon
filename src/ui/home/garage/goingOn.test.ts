import { expect, it } from 'vitest';
import { advance, type Business, develop, opened, type Reply, waitsFor } from '../../../business';
import { arrivalsIn } from '../../../business/news/arrivals';
import { playThrough, startGame, untilStop, seenNow } from '../../../business/testing/play';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { blankPhone } from '../blank';
import { comingUp } from './coming';
import { goingOn } from './goingOn';
import { doubtText, newsText, outcomeText } from './words';

const phone = (year: number, day?: string): PhoneDesign => ({
  ...blankPhone(year, day),
  id: `p${year}`,
  name: 'Kite',
  stage: 'locked',
});
const kinds = (business: Business, designs: PhoneDesign[] = []) =>
  goingOn(business, designs).map((g) => g.kind);
function pass(business: Business, days: number, designs: PhoneDesign[] = []): Business {
  let now = business;
  for (const end = business.day + days; now.day < end;)
    now = now.showing.length ? seenNow(now) : advance(now, designs).business;
  return now;
}

it('has nothing on the wall on the first morning', () => {
  expect(kinds(opened(2007, 1))).toEqual([]);
});

it('hangs up the statement of a month on its last day and takes it down after ten', () => {
  const company = opened(2007, 1);
  const end = pass(company, 30);
  expect(goingOn(end, []).find((g) => g.kind === 'month')).toMatchObject({
    period: { year: 2007, month: 1 },
    // The money it began with came in the same month, and is no news.
    change: -30_000_00,
  });
  expect(kinds(pass(company, 35))).toContain('month');
  expect(kinds(pass(company, 45))).not.toContain('month');
});

it('tells what has just arrived, and forgets it after some days', () => {
  const year = Array.from({ length: 360 }, (_, i) => kinds(pass(opened(2012, 1), i + 1)));
  const told = year.filter((k) => k.includes('news')).length;
  expect(told).toBeGreaterThan(40);
  expect(told).toBeLessThan(300);
});

it('follows a phone from the bench to the shops', () => {
  const game = untilStop(startGame(phone(2007, '01-01')));
  const [job] = goingOn(game.business, game.designs);
  expect(job).toMatchObject({ kind: 'job', waits: true, progress: { next: 'prototype', days: 0 } });

  const sold = playThrough(phone(2007, '01-01'), 1);
  const [product] = sold.business.products;
  const open = {
    ...sold.business,
    showing: [],
    day: product!.launched + 10,
    products: [{ ...product!, closed: null }],
  };
  expect(kinds(open, sold.designs)[0]).toBe('sale');
});

it('lights up a concept on the day its last part is on sale, and lets it rest after some days', () => {
  const concept: PhoneDesign = { ...template(2012, 'top'), id: 'c', stage: 'locked' };
  let now = opened(2012, 1);
  expect(waitsFor(concept, now).length).toBeGreaterThan(0);
  while (waitsFor(concept, now).length) {
    expect(kinds(now, [concept])).not.toContain('ready');
    now = pass(now, 1, [concept]);
  }
  expect(kinds(now, [concept])).toContain('ready');
  expect(kinds(pass(now, 12, [concept]), [concept])).not.toContain('ready');
});

it('keeps the light on over a concept of a later year that could be built already', () => {
  const early: PhoneDesign = { ...blankPhone(2007), id: 'c', year: 2009, stage: 'locked' };
  expect(kinds(opened(2008, 1), [early])).toContain('ready');
});

it('knows what is coming, and never news of the shops', () => {
  const design = phone(2007, '01-01');
  const company = opened(2007, 1);
  expect(comingUp(company, []).map((c) => [c.day, c.costs])).toEqual([
    [30, 30_000_00],
    [58, 30_000_00],
    [89, 30_000_00],
  ]);
  const { business } = develop(company, design)!;
  const list = comingUp(business, [design]);
  expect(list.map((c) => c.what)).toEqual([
    'Prototype',
    'Test lab',
    'Pay and rent',
    'Factory sample',
    'Price',
    'Stock order',
    'Pay and rent',
    'Launch day',
    'Pay and rent',
  ]);
  expect(list.find((c) => c.key === 'lab')).toMatchObject({
    day: 20,
    costs: 25_000_00,
    about: 'Kite',
  });
  expect(list.find((c) => c.key === 'sample')).toMatchObject({ costs: 120_000_00 });
});

it('tells for a while what an answer about the box has led to', () => {
  const sold = playThrough(phone(2007, '01-01'), 1);
  const [product] = sold.business.products;
  const hurt = { after: 3, keep: 0.5, fades: 0.94, back: 322, mended: 0, fans: 349 };
  const told = (reply: Reply | null, days: number) => {
    const doubted = { kind: 'fall' as const, week: 3, reply };
    const claims = { printed: [], gain: 0, repeated: null, doubted };
    const products = [{ ...product!, closed: null, claims, ...(reply && { hurt }) }];
    const day = product!.launched + 21 + days;
    const cards = goingOn({ ...sold.business, showing: [], day, products }, sold.designs);
    return cards.find((g) => g.kind === 'doubt');
  };
  expect(told(null, 0)).toBeUndefined();
  expect(told('silent', 0)).toMatchObject({ reply: 'silent', hurt: { back: 322 } });
  expect(told('silent', 13)).toBeDefined();
  expect(told('silent', 14)).toBeUndefined();
  expect(doubtText('insist', hurt)).toBe('Its box was proved wrong');
  expect(doubtText('insist', { ...hurt, keep: 1 })).toBe('Its box was proved right');
  expect(outcomeText(hurt)).toBe('322 back, 349 fans lost');
  expect(outcomeText({ ...hurt, back: 0, fans: -1 })).toBe('1 fan won by it');
});

it('says what a new thing is, not only what it is called', () => {
  const texts = new Map(arrivalsIn(2012).map((a) => [a.kind, newsText(a)]));
  expect(texts.get('rivals')).toMatch(/, a rival’s phone$/);
  expect(texts.get('chips')).toMatch(/, chip$/);
  const boxes = [2008, 2012, 2016].flatMap(arrivalsIn).filter((a) => a.kind === 'boxPattern');
  for (const box of boxes) expect(newsText(box)).toMatch(/, box print$/);
});
