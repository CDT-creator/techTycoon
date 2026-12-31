import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { today, waitingFor } from '../business';
import type { Happening } from '../business/types';
import { template } from '../design/templates';
import { FakeDrawer } from './fakes';
import { parseSave } from './save';
import { lastingCopies } from './shelf';
import { BEFORE_ORDER, openGame } from './store';

let drawer: FakeDrawer;
let game: ReturnType<typeof openGame>;
const get = () => game.useGame.getState();
const first = () => get().designs[0]!;
const texts = () => get().diary.map((e) => e.text);
const copies = () => get().slots[0]!.copies.map((c) => c.name);
const START = new Date('2026-05-03T14:05:00');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(START);
  // The same luck for every company here: a clean sample and an ordinary launch.
  vi.spyOn(Math, 'random').mockReturnValue(0.137);
  drawer = new FakeDrawer();
  game = openGame(drawer);
  get().found({ founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A signed phone of a year, on its shelf. */
function drawPhone(name = 'Nightjar', year = 2007): string {
  const { id: _id, createdAt: _at, updatedAt: _then, ...rest } = template(year, 'middle');
  const id = get().start({ ...rest, name, aim: 'everyday', id: `p-${name}` });
  get().lock(id);
  return id;
}
/** Whatever the clock stands still for has been looked at. */
function look() {
  const showing = get().business?.showing[0];
  if (showing) get().seen(showing);
}
/** Days until something waits. */
function wait(most = 500): Happening[] {
  const all: Happening[] = [];
  for (let i = 0; i < most && !waitingFor(get().business!); i++) {
    all.push(...get().tick());
    vi.advanceTimersByTime(2000);
  }
  return all;
}
/** To a stop, giving every question on the way the plainest answer. */
function until(stop: string) {
  for (let i = 0; i < 12; i++) {
    wait();
    const waiting = waitingFor(get().business!);
    if (waiting?.for !== 'answer' || waiting.stop === stop) return;
    const answers: Record<string, () => boolean> = {
      prototype: () => get().answerPrototype('ok') || get().answerPrototype('second'),
      lab: () => get().answerLab('plan'),
      sample: () => get().answerSample('ok') || get().answerSample('fix'),
      price: () => get().settlePrice(),
    };
    expect(answers[waiting.stop]!()).toBe(true);
  }
}

describe('a company of step 1', () => {
  it('has no calendar until it opens, and nothing about business can be done', () => {
    const id = drawPhone();
    expect(get().business).toBeUndefined();
    expect(get().develop(id)).toBe(false);
    expect(get().tick()).toEqual([]);
    expect(get().order(1000, 'none')).toBe(false);
    look();
    get().setSpeed(4);
    expect(get().business).toBeUndefined();
    // An old save opens without one too.
    const save = get().saveOf()!;
    expect(parseSave(JSON.stringify(save))!.business).toBeUndefined();
  });

  it('opens once, on 1 January of the year it chose, with every phone it had', () => {
    const id = drawPhone();
    expect(get().openBusiness(2007)).toBe(true);
    expect(get().openBusiness(2012)).toBe(false);
    expect(today(get().business!)).toMatchObject({ year: 2007, month: 1, day: 1 });
    expect(first().id).toBe(id);
    expect(texts()[0]).toBe('Opened for business on 1 January 2007');
    expect(get().running).toBe(false);
  });
});

describe('a phone on its way', () => {
  beforeEach(() => void drawPhone());

  it('goes through every stop, and the diary tells it as the player would', () => {
    const { id } = first();
    get().openBusiness(2007);
    expect(get().develop(id)).toBe(true);
    expect(get().develop(id)).toBe(false);
    until('price');
    expect(get().aimAt('students')).toBe(true);
    expect(get().aimAt('everyday')).toBe(true);
    expect(get().askMarket()).toBe(true);
    expect(get().askMarket()).toBe(false);
    expect(get().setPrice(235)).toBe(true);
    expect(get().business!.project!.price).toEqual({ group: 'everyday', dollars: 235 });
    get().settlePrice();
    until('plan');
    expect(get().order(12_000, 'medium')).toBe(true);
    expect(texts()[0]).toBe('Ordered 12,000 of Nightjar');
    const days = wait();
    expect(days.at(-1)).toMatchObject({ kind: 'launch', design: id, stops: true });
    expect(texts()[0]).toMatch(/^Launched Nightjar: \d\.\d from the reviewers$/);
    look();
    expect(get().reorder(id, 2000)).toBe(true);
    expect(get().clearStock(id)).toBe(true);
    expect(get().clearStock(id)).toBe(false);
    expect(texts()[0]).toMatch(/^Finished the sale of Nightjar: \$[\d,]+ of (loss|profit)$/);
    // Every line can follow "Yesterday you".
    for (const text of texts()) expect(text).toMatch(/^[A-Z][a-z]+ /);
  });

  it('can be changed less and less, and is never scrapped once it is on the bench', () => {
    const { id } = first();
    get().openBusiness(2007);
    get().develop(id);
    const signed = first();
    const wider = (d: typeof signed) => ({ ...d, body: { ...d.body, width: 80 } });
    const drawer = (d: typeof signed) => ({ ...d, box: { ...d.box, room: 0.7 } });
    get().edit(id, wider);
    get().edit(id, (d) => ({ ...d, name: 'Other' }));
    get().unlock(id);
    get().remove(id);
    get().restore({ ...signed, name: 'Older' });
    expect(first()).toBe(signed);
    get().edit(id, drawer);
    expect(first()).toMatchObject({ stage: 'locked', box: { room: 0.7 } });
    until('plan');
    get().order(12_000, 'none');
    const ordered = first();
    get().edit(id, (d) => ({ ...d, box: { ...d.box, room: 0.1 } }));
    get().undo();
    expect(first()).toBe(ordered);
    // The next model starts from a copy, and that one is free.
    const copy = get().duplicate(id)!;
    get().edit(copy, wider);
    expect(first()).toMatchObject({ id: copy, stage: 'draft', body: { width: 80 } });
    // Nobody could buy the one before it yet, so there is nothing to learn from it.
    expect(first().after).toBeUndefined();
    get().remove(copy);
    expect(get().designs).toHaveLength(1);
    wait();
    const next = get().duplicate(id)!;
    expect(first()).toMatchObject({ id: next, after: id });
    const saved = parseSave(JSON.stringify(get().saveOf()))!;
    expect(saved.designs[0]).toMatchObject({ id: next, after: id });
  });

  it('undo never reaches back across a decision', () => {
    const { id } = first();
    get().openBusiness(2007);
    get().edit(id, (d) => ({ ...d, box: { ...d.box, room: 0.7 } }));
    expect(get().past).toHaveLength(1);
    get().develop(id);
    expect(get().past).toHaveLength(0);
    until('price');
    get().edit(id, (d) => ({ ...d, box: { ...d.box, room: 0.2 } }));
    get().undo();
    expect(first().box.room).toBe(0.7);
    get().redo();
    get().setPrice(250);
    get().undo();
    expect(first().box.room).toBe(0.2);
  });

  it('shelving frees the bench and the phone', () => {
    const { id } = first();
    get().openBusiness(2007);
    get().develop(id);
    expect(get().shelve()).toBe(true);
    expect(get().business!.project).toBeNull();
    get().remove(id);
    expect(get().designs).toHaveLength(0);
  });

  it('an older one is brought up to the year and keeps its signature where nothing else changed', () => {
    const { id } = first();
    get().openBusiness(2008);
    expect(get().develop(id)).toBe(false);
    expect(get().bringUp(id)).toBe(true);
    expect(first()).toMatchObject({ year: 2008, stage: 'locked' });
    expect(get().bringUp(id)).toBe(false);
    expect(get().develop(id)).toBe(true);
  });
});

describe('the day a phone is drawn from', () => {
  const day = () => first().day;
  /** Days without anything on the bench, whatever the papers say. */
  const live = (days: number) => {
    for (let i = 0; i < days; i++) {
      while (waitingFor(get().business!)) look();
      get().tick();
    }
  };

  it('is today for a new phone of this year, and none for any other', () => {
    get().start({ ...template(2009, 'middle') });
    expect(day()).toBeUndefined();
    get().openBusiness(2009);
    get().start({ ...template(2009, 'middle', '01-01'), id: 'a' });
    expect(day()).toBe('01-01');
    live(40);
    get().start({ ...template(2009, 'middle', '02-10'), id: 'b' });
    expect(day()).toBe('02-10');
    get().start({ ...template(2012, 'middle'), id: 'c' });
    expect(first()).toMatchObject({ id: 'c', year: 2012 });
    expect(day()).toBeUndefined();
  });

  it('is none for a concept: one with something still to come, or one that wants the whole year', () => {
    get().openBusiness(2010);
    // Its picture of 640 lines comes in June.
    get().start({ ...template(2010, 'top') });
    expect(day()).toBeUndefined();
    get().start({ ...template(2010, 'middle', '01-01'), day: undefined, id: 'w' }, true);
    expect(day()).toBeUndefined();
  });

  it('never moves by itself, and moves to today when it is asked to', () => {
    get().openBusiness(2010);
    const id = get().start({ ...template(2010, 'middle', '01-01') });
    live(120);
    expect(day()).toBe('01-01');
    expect(get().bringUp(id)).toBe(true);
    expect(day()).toBe('05-01');
    expect(texts()[0]).toBe(`Brought ${first().name} up to 1 May 2010`);
    expect(get().bringUp(id)).toBe(false);
  });

  it('is today again for the next model and for a phone that goes on the bench', () => {
    const id = drawPhone('Nightjar', 2007);
    expect(day()).toBeUndefined();
    get().openBusiness(2007);
    live(20);
    get().develop(id);
    expect(day()).toBe('01-21');
    get().shelve();
    live(30);
    get().duplicate(id);
    expect(first()).toMatchObject({ stage: 'draft', year: 2007, day: '02-20' });
  });

  it('is kept, with what the company has of its own, and nonsense is not', () => {
    get().openBusiness(2010);
    const id = get().start({ ...template(2010, 'middle', '01-01'), own: ['chips/vela1'] });
    get().saveNow();
    const again = openGame(drawer).useGame.getState().designs[0]!;
    expect(again).toMatchObject({ id, day: '01-01', own: ['chips/vela1'] });
    const [odd] = parseSave(
      JSON.stringify({
        ...get().saveOf()!,
        designs: [{ ...first(), day: '13-45', own: ['chips/none', 4, 'lenses/peri8'] }],
      }),
    )!.designs;
    // Without a day that makes sense a draft of this year begins with today.
    expect(odd!.day).toBe('01-01');
    expect(odd!.own).toEqual(['lenses/peri8']);
  });

  it('stops the clock for a real first, and only for that', () => {
    get().openBusiness(2007);
    get().setRunning(true);
    const told: Happening[] = [];
    while (!waitingFor(get().business!)) told.push(...get().tick());
    expect(told.at(-1)).toEqual({ kind: 'first', part: 'frames/goldPlated', stops: true });
    expect(told.filter((h) => h.kind === 'arrivals').length).toBeGreaterThan(3);
    // It is still there after a reload, and gone once it was looked at.
    const again = openGame(drawer).useGame;
    expect(waitingFor(again.getState().business!)).toMatchObject({
      showing: { kind: 'first', part: 'frames/goldPlated' },
    });
    again.getState().seen({ kind: 'first', part: 'frames/goldPlated' });
    expect(waitingFor(again.getState().business!)).toBeNull();
  });
});

describe('keeping it', () => {
  const texted = () => [...drawer.kept.values()].join('');

  it('days that go by are written down with the next thing that happens, not one by one', () => {
    const id = drawPhone();
    get().openBusiness(2007);
    get().develop(id);
    get().saveNow();
    const before = texted();
    get().setRunning(true);
    for (let i = 0; i < 5; i++) {
      get().tick();
      vi.advanceTimersByTime(2000);
    }
    expect(texted()).toBe(before);
    get().setRunning(false);
    expect(texted()).not.toBe(before);
    expect(openGame(drawer).useGame.getState().business!.day).toBe(5);
  });

  it('a page that is put away loses nothing, and a game that is opened stands still', () => {
    drawPhone();
    get().openBusiness(2007);
    get().setRunning(true);
    get().tick();
    game.keeper.hide();
    const again = openGame(drawer).useGame.getState();
    expect(again.business).toEqual(get().business);
    expect(again.running).toBe(false);
  });

  it('a copy is kept before an order and after a launch, however soon after another', () => {
    const id = drawPhone();
    get().openBusiness(2007);
    get().develop(id);
    until('plan');
    const cash = get().business!.money.cash;
    get().order(12_000, 'medium');
    expect(copies()[0]).toBe('Before ordering 12,000 of Nightjar');
    wait();
    expect(copies()[0]).toBe('Launched Nightjar');
    const copy = get().slots[0]!.copies.find((c) => c.name.startsWith(BEFORE_ORDER))!;
    expect(get().restoreCopy(1, copy.id)).toBe(true);
    expect(get().business!.money.cash).toBe(cash);
    expect(waitingFor(get().business!)).toMatchObject({ stop: 'plan' });
  });

  it('the copy from before the last order outlives newer ones', () => {
    const names = (list: string[]) =>
      lastingCopies(list.map((name) => ({ name }))).map((c) => c.name);
    expect(names(['d', 'c', 'b', 'a'])).toEqual(['d', 'c', 'b']);
    expect(names(['d', 'c', 'b', `${BEFORE_ORDER} 2`, `${BEFORE_ORDER} 1`])).toEqual([
      'd',
      'c',
      `${BEFORE_ORDER} 2`,
    ]);
    expect(names([`${BEFORE_ORDER} 2`, 'c', 'b', `${BEFORE_ORDER} 1`])).toEqual([
      `${BEFORE_ORDER} 2`,
      'c',
      'b',
    ]);
  });

  it('when the browser is full, the way back from an order goes last', () => {
    const id = drawPhone();
    get().openBusiness(2007);
    get().develop(id);
    until('plan');
    get().order(12_000, 'medium');
    wait();
    look();
    wait();
    expect(copies().some((name) => name.startsWith(BEFORE_ORDER))).toBe(true);
    const before = copies().length;
    // No room for even one more sketch, so something has to go for it.
    drawer.limit = drawer.size + 1000;
    for (let i = 0; i < 2; i++) {
      get().start({ name: `Sketch ${i}` });
      get().saveNow();
    }
    expect(copies().filter((name) => name.startsWith(BEFORE_ORDER))).toHaveLength(1);
    expect(copies().length).toBeLessThan(before);
    expect(openGame(drawer).useGame.getState().business).toEqual(get().business);
  });

  it('a save code carries the whole company across', () => {
    const id = drawPhone();
    get().openBusiness(2007);
    get().develop(id);
    until('lab');
    const save = parseSave(JSON.stringify(get().saveOf()))!;
    const elsewhere = openGame(new FakeDrawer()).useGame;
    expect(elsewhere.getState().addGame(save)).toBe(1);
    expect(elsewhere.getState().business).toEqual(get().business);
  });

  it('each company has its own calendar', () => {
    drawPhone();
    get().openBusiness(2007);
    get().newSlot();
    expect(get().business).toBeUndefined();
    get().found({ founder: 'Ada', name: 'Tin Harbour', logo: 'orbit', colour: '#112233' });
    get().openBusiness(2015);
    expect(get().business!.opened).toBe(2015);
    get().openSlot(1);
    expect(get().business!.opened).toBe(2007);
  });

  it('a stop on the screen is left when the phone behind it is gone', () => {
    const id = drawPhone();
    get().openBusiness(2007);
    get().develop(id);
    until('price');
    get().go({ name: 'price' });
    get().saveNow();
    const keep = get().business!;
    expect(keep.project!.waits).toBe('price');
    get().openSlot(1);
    expect(get().stack.at(-1)).toEqual({ name: 'price' });
  });
});
