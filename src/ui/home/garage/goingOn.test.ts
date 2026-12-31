import { expect, it } from 'vitest';
import { advance, type Business, develop, opened, seen, waitsFor } from '../../../business';
import { playThrough, startGame, untilStop } from '../../../business/testing/play';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { blankPhone } from '../blank';
import { comingUp } from './coming';
import { goingOn } from './goingOn';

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
    now = now.showing.length ? seen(now) : advance(now, designs).business;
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
