import { describe, expect, it } from 'vitest';
import { opened, repairBusiness, totalOf, waitingFor } from '../../../business';
import type { World } from '../../../state/dev';
import { NO_MONEY, goToDay, skip, toNext } from './days';
import { withCash } from './stock';
import { type Goal, jump } from './stops';

const GOALS: Goal[] = [
  'prototype',
  'lab',
  'sample',
  'price',
  'plan',
  'launch',
  'firstWeek',
  'lastWeek',
];
const company = (year = 2007): World => ({ business: opened(year, 11), designs: [] });

/** A company the rules could have come to: a save of it needs no mending, and its sums add up. */
function expectSound({ business, designs }: World) {
  expect(business).toMatchObject(repairBusiness(JSON.parse(JSON.stringify(business)), designs)!);
  const booked = business.money.periods.reduce((sum, { sums }) => sum + totalOf(sums), 0);
  expect(booked).toBe(business.money.cash);
}
/** What the clock waits for once a goal is reached. */
function expectAt(goal: Goal, { business }: World) {
  const waiting = waitingFor(business);
  if (goal === 'launch') expect(waiting).toMatchObject({ showing: { kind: 'launch' } });
  else if (goal === 'firstWeek' || goal === 'lastWeek') expect(waiting).toBeNull();
  else expect(waiting).toMatchObject({ for: 'answer', stop: goal });
}

describe('jumps', () => {
  it.each([2007, 2013, 2019, 2026])('reach every goal from an empty bench in %i', (year) => {
    for (const goal of GOALS) {
      const { world, held, stack } = jump(company(year), goal);
      expect(held).toBeNull();
      expect(stack).toHaveLength(2);
      expectAt(goal, world);
      expectSound(world);
    }
  });

  it('reach every goal from every other, with one phone on the bench at most', () => {
    for (const from of GOALS)
      for (const to of GOALS) {
        const start = jump(company(), from).world;
        const rich = { ...start, business: withCash(start.business, 1e10) };
        const { world, held } = jump(rich, to);
        expect(held, `${from} to ${to}`).toBeNull();
        expectAt(to, world);
        expectSound(world);
        expect(world.business.day).toBeGreaterThanOrEqual(start.business.day);
      }
  });

  it('go on with the phone on the bench while a stop is before it', () => {
    const at = jump(company(), 'prototype').world;
    const on = jump(at, 'price').world;
    expect(on.business.project!.design).toBe(at.business.project!.design);
    const back = jump(on, 'lab').world;
    expect(back.business.project!.design).not.toBe(on.business.project!.design);
  });

  it('change nothing where there is no money for a phone', () => {
    const { business, designs } = company();
    const poor = { designs, business: withCash(business, -business.money.cash) };
    const { world, held } = jump(poor, 'lab');
    expect(world).toBe(poor);
    expect(held).toMatch(/money/);
  });
});

describe('time', () => {
  it('passes by so many days, and stops for a question', () => {
    const start = company();
    expect(skip(start, 7).world.business.day).toBe(7);
    const lab = jump(start, 'lab').world;
    const stopped = skip(lab, 30);
    expect(stopped.world.business.day).toBe(lab.business.day);
    expect(stopped.held).toMatch(/test lab/);
  });

  it('runs to a date, with news put away and questions answered', () => {
    const lab = jump(company(), 'lab').world;
    const rich = { ...lab, business: withCash(lab.business, 1e11) };
    const { world, held } = goToDay(rich, 1500);
    expect(held).toBeNull();
    expect(world.business.day).toBe(1500);
    expect(world.business.products).toHaveLength(1);
    expectSound(world);
  });

  it('says so when the money ends before the date', () => {
    const { business, designs } = company();
    const { held } = goToDay({ designs, business: withCash(business, 0) }, 6000);
    expect(held).toBe(NO_MONEY);
  });

  it('goes from one question to the next', () => {
    const start = jump(company(), 'price').world;
    expect(toNext(start).world.business).toBe(start.business);
    const evening = jump(company(), 'launch').world;
    const next = toNext(evening);
    expect(next.held).toBeNull();
    expect(waitingFor(next.world.business)).toMatchObject({ showing: { kind: 'closed' } });
    expect(toNext(company()).held).toMatch(/whole year/);
  });
});
