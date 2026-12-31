import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BEFORE_ORDER, openGame } from './store';
import { openCompany } from './testing';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(new Date('2026-05-03T14:05:00'));
});
afterEach(() => void vi.useRealTimers());

type Player = ReturnType<typeof openCompany>;
const wayBack = ({ get }: Player) =>
  get().slots[0]!.copies.find((c) => c.name.startsWith(BEFORE_ORDER));

describe('the way back from an order', () => {
  it('is there after a second order as well, and leads to the hour before it', () => {
    const player = openCompany(13);
    const { get, id, until, look, business } = player;
    until('plan');
    expect(get().order(11_900, 'none')).toBe(true);
    until('launch');
    look();
    for (let i = 0; i < 7; i++) get().tick();
    const before = business();
    expect(before.products[0]!.tally.weeks).toHaveLength(1);
    expect(get().reorder(id, 2000)).toBe(true);
    const copy = wayBack(player)!;
    expect(copy.name).toBe(`${BEFORE_ORDER} 2,000 more of Nightjar`);
    expect(get().restoreCopy(1, copy.id)).toBe(true);
    expect(business()).toEqual(before);
  });

  it('comes before the order: without room for it nothing is ordered, and the reason is told', () => {
    const player = openCompany(13);
    const { get, drawer, until, business } = player;
    until('plan');
    get().saveNow();
    get().keepCopy('Mine');
    const before = business();
    const copies = get().slots[0]!.copies.map((c) => c.name);
    // Not even the older copies would make enough room.
    const named = [...drawer.kept].filter(([key]) => key.includes('/copy/'));
    drawer.limit =
      drawer.size - named.reduce((sum, [key, text]) => sum + key.length + text.length, 0);
    drawer.limit += 5000;
    expect(get().order(20_000, 'none')).toBe(false);
    expect(business()).toBe(before);
    expect(get().saveNews).toMatchObject({ tone: 'warning', text: expect.stringMatching(/room/) });
    expect(get().slots[0]!.copies.map((c) => c.name)).toEqual(copies);
    // With room again the same order goes through.
    drawer.limit = Infinity;
    expect(get().order(20_000, 'none')).toBe(true);
    expect(wayBack(player)).toBeDefined();
  });

  it('loses no copy to a storage that takes nothing any more', () => {
    const player = openCompany(13);
    const { get, drawer, until, business } = player;
    until('plan');
    get().saveNow();
    const [before, kept] = [business(), [...drawer.kept]];
    for (const mood of ['refuses', 'forgets'] as const) {
      drawer.mood = mood;
      expect(get().order(2000, 'none')).toBe(false);
    }
    expect(business()).toBe(before);
    expect(get().saveNews?.tone).toBe('warning');
    drawer.mood = 'works';
    // Every record and every copy is as it was.
    for (const [key, text] of kept.filter(([key]) => key.includes('slot')))
      expect(drawer.kept.get(key)).toBe(text);
  });

  it('may have the place of older automatic copies, and is still there once the order is saved', () => {
    const player = openCompany(13);
    const { get, drawer, until, business } = player;
    until('plan');
    get().saveNow();
    drawer.limit = drawer.size + 3500;
    expect(get().order(20_000, 'none')).toBe(true);
    // The next saves go over both records of the slot.
    for (const speed of [2, 4] as const) {
      get().setSpeed(speed);
      expect(get().saveNow()).toBe(true);
    }
    const again = openGame(drawer).useGame.getState();
    expect(again.business).toEqual(business());
    expect(again.slots[0]!.copies.some((c) => c.name.startsWith(BEFORE_ORDER))).toBe(true);
  });
});

it('the clock stands once an order has taken the last of the money, and only that once', () => {
  const { get, until, business } = openCompany(13);
  until('plan');
  get().setRunning(true);
  expect(get().order(20_000, 'none')).toBe(true);
  expect(business().money.cash).toBeLessThan(0);
  expect(get().running).toBe(false);
  get().setRunning(true);
  get().tick();
  expect(get().running).toBe(true);
});

it('two tabs at the same price have nothing more to tell each other', () => {
  const a = openCompany(13);
  a.until('price');
  a.get().saveNow();
  const b = openGame(a.drawer);
  const other = b.useGame.getState;
  expect(a.get().setPrice(235)).toBe(true);
  a.get().saveNow();
  b.keeper.follow();
  expect(other().business!.project!.price!.dollars).toBe(235);
  const kept = JSON.stringify([...a.drawer.kept]);
  for (let i = 0; i < 4; i++) {
    // The price that is there already is no decision, so neither tab writes it down again.
    expect(other().setPrice(235)).toBe(true);
    expect(a.get().setPrice(235)).toBe(true);
    vi.advanceTimersByTime(2000);
    b.keeper.follow();
    a.keeper.follow();
  }
  expect(JSON.stringify([...a.drawer.kept])).toBe(kept);
  expect(a.get().clash).toBeNull();
});

it('a page that is out of date does not put away what came after it', () => {
  const { get, until, business } = openCompany(13);
  until('plan');
  get().order(10_000, 'none');
  until('launch');
  const now = business().showing;
  expect(now[0]!.kind).toBe('launch');
  get().seen({ kind: 'first', part: 'frames/goldPlated' });
  get().seen({ kind: 'launch', design: 'another' });
  expect(business().showing).toEqual(now);
  get().seen(now[0]!);
  expect(business().showing).toEqual(now.slice(1));
});

it('a test on the rig is paid, written down, counted and answered in one go', () => {
  const { get, useGame, until, business } = openCompany(1);
  until('lab');
  const project = business().project!;
  const hidden = ['cardForgot', ...project.bugs.hidden.slice(1)];
  useGame.setState({
    business: { ...business(), project: { ...project, bugs: { ...project.bugs, hidden } } },
  });
  const { cash } = business().money;
  let changes = 0;
  useGame.subscribe((now, was) => (changes += Number(now.business !== was.business)));
  const run = get().runRig({ test: 'drop', metres: 1.2, side: 'corner' })!;
  expect(changes).toBe(1);
  expect(run.found!.bug!.id).toBe('cardForgot');
  expect(business().money.cash).toBe(cash - 4000_00);
  const { trials, bugs } = business().project!;
  expect(trials).toMatchObject({ done: ['drop'], finds: 1, found: ['cardForgot'] });
  expect(trials!.shown.fall).toBeDefined();
  expect(bugs.hidden).not.toContain('cardForgot');
  // The same side again breaks one more prototype, but it is no other try.
  expect(get().runRig({ test: 'drop', metres: 1, side: 'back' })!.found).toBeNull();
  expect(business().money.cash).toBe(cash - 8000_00);
});
