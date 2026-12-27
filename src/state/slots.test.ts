import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newPhone } from '../design/defaults';
import type { Company } from '../design/types';
import { memoryDrawer } from './drawer';
import { FakeDrawer } from './fakes';
import { OLD_SAVE } from './shelf';
import { openGame } from './store';
import type { SaveData } from './types';

const MINUTE = 60_000;
const moth: Company = { founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' };
const kite: Company = { founder: 'Ada', name: 'Kite Works', logo: 'monogram', colour: '#2244aa' };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-05-03T14:05:00'));
});
afterEach(() => vi.useRealTimers());

/** Opens the game on a drawer, as a visit or a tab would. */
function visit(drawer = new FakeDrawer()) {
  const { useGame, keeper } = openGame(drawer);
  const get = useGame.getState;
  return {
    drawer,
    keeper,
    get,
    /** Time passes, so the autosave runs. */
    wait: (ms = 1000) => vi.advanceTimersByTime(ms),
    phones: () => get().designs.map((d) => d.name),
    slot: (n: number) => get().slots[n - 1]!,
    copies: (n = get().slot, kind = 'auto') =>
      get()
        .slots[n - 1]!.copies.filter((c) => c.kind === kind)
        .map((c) => c.name),
  };
}
/** A company with one phone, saved. */
function founded(drawer = new FakeDrawer(), company = moth, phone = 'Nightjar') {
  const v = visit(drawer);
  v.get().found(company);
  v.get().start({ name: phone });
  v.wait();
  return v;
}

const oldSave = (over: object = {}) =>
  JSON.stringify({
    version: 1,
    company: moth,
    designs: [newPhone({ id: 'a', name: 'Nightjar' }), newPhone({ id: 'b', name: 'Café' })],
    diary: [{ at: 5, key: 'x', text: 'Founded Moth & Lamp' }],
    settings: { music: false, theme: 'dark', units: 'imperial' },
    lastSeen: 9,
    ...over,
  });

describe('the save of the first version', () => {
  it('moves into slot 1 and stays where it was as a backup', () => {
    const drawer = new FakeDrawer();
    const text = oldSave();
    drawer.set(OLD_SAVE, text);
    const v = visit(drawer);
    expect(v.get().company).toEqual(moth);
    expect(v.phones()).toEqual(['Nightjar', 'Café']);
    expect(v.get().diary).toHaveLength(1);
    expect(v.get().previousVisit).toBe(9);
    expect(v.get().slot).toBe(1);
    expect(v.get().settings).toMatchObject({ music: false, units: 'imperial', musicVolume: 0.6 });
    expect(v.get().settings).not.toHaveProperty('theme');
    v.get().start({ name: 'New' });
    v.wait();
    expect(drawer.get(OLD_SAVE)).toBe(text);
    expect(visit(drawer).phones()).toEqual(['New', 'Nightjar', 'Café']);
  });

  it('is not brought back once its company was removed', () => {
    const drawer = new FakeDrawer();
    drawer.set(OLD_SAVE, oldSave());
    visit(drawer).get().removeSlot(1);
    const again = visit(drawer);
    expect(again.get().company).toBeNull();
    expect(again.get().stack).toEqual([{ name: 'welcome' }]);
  });

  it('says so when it cannot be read, and leaves it alone', () => {
    const drawer = new FakeDrawer();
    drawer.set(OLD_SAVE, oldSave().slice(0, -30));
    const v = visit(drawer);
    expect(v.get().saveNews).toMatchObject({ tone: 'warning' });
    expect(v.get().company).toBeNull();
    expect(drawer.get(OLD_SAVE)).not.toBeNull();
  });

  it('is still played when there is no room to move it', () => {
    const drawer = new FakeDrawer();
    drawer.set(OLD_SAVE, oldSave());
    drawer.limit = drawer.size + 500;
    const v = visit(drawer);
    expect(v.phones()).toEqual(['Nightjar', 'Café']);
    v.keeper.hide();
    expect(v.get().saveFailed).toBe(true);
    drawer.limit = Infinity;
    v.keeper.hide();
    expect(v.get().saveFailed).toBe(false);
    expect(visit(drawer).get().slot).toBe(1);
  });

  it('gives new fields their usual values', () => {
    const drawer = new FakeDrawer();
    const { aim: _aim, stage: _stage, software: _software, ...before } = newPhone({ id: 'a' });
    drawer.set(OLD_SAVE, oldSave({ designs: [before] }));
    expect(visit(drawer).get().designs[0]).toMatchObject({
      aim: 'everyday',
      stage: 'draft',
      software: { support: 2 },
    });
  });
});

describe('saving by itself', () => {
  it('saves soon after a change and when the page is put away', () => {
    const v = founded();
    v.get().edit(v.get().designs[0]!.id, (d) => ({ ...d, name: 'Moorhen' }));
    expect(visit(v.drawer).phones()).toEqual(['Nightjar']);
    v.wait();
    expect(visit(v.drawer).phones()).toEqual(['Moorhen']);
    v.get().edit(v.get().designs[0]!.id, (d) => ({ ...d, name: 'Dabchick' }));
    v.keeper.hide();
    expect(visit(v.drawer).phones()).toEqual(['Dabchick']);
  });

  it('writes nothing when nothing changed', () => {
    const v = founded();
    const before = new Map(v.drawer.kept);
    v.keeper.hide();
    v.get().go({ name: 'settings' });
    v.wait();
    expect(v.drawer.kept).toEqual(before);
  });

  it('keeps the player’s settings apart from the company', () => {
    const v = founded();
    v.get().setSettings({ units: 'imperial' });
    v.wait();
    v.get().removeSlot(1);
    expect(visit(v.drawer).get().settings.units).toBe('imperial');
  });

  it('mends settings that make no sense', () => {
    const v = founded();
    v.get().setSettings({ musicVolume: 7, quality: 'best' as 'high', track: 3 as never });
    v.wait();
    expect(visit(v.drawer).get().settings).toMatchObject({
      musicVolume: 1,
      quality: 'auto',
      track: 'auto',
    });
  });

  it('says when the browser will not store the game, and tries again', () => {
    const v = founded();
    v.drawer.mood = 'refuses';
    v.get().start({ name: 'Second' });
    v.wait();
    expect(v.get().saveFailed).toBe(true);
    v.drawer.mood = 'works';
    v.keeper.hide();
    expect(v.get().saveFailed).toBe(false);
    expect(visit(v.drawer).phones()).toEqual(['Second', 'Nightjar']);
  });

  it('notices a browser that says yes and keeps something else', () => {
    const v = founded();
    v.drawer.mood = 'forgets';
    v.get().start({ name: 'Second' });
    v.wait();
    expect(v.get().saveFailed).toBe(true);
    // The save before it is still whole.
    expect(visit(v.drawer).phones()).toEqual(['Nightjar']);
  });

  it('plays on without any storage, and says that nothing is kept', () => {
    const { useGame, keeper } = openGame(memoryDrawer());
    useGame.getState().found(moth);
    keeper.saveNow();
    expect(useGame.getState()).toMatchObject({ slot: 1, saveFailed: true });
    expect(useGame.getState().keepCopy('A copy')).toBe(true);
  });
});

describe('damage', () => {
  /** Two saves: the last has two phones, the one before has one. */
  function twice() {
    const v = founded();
    v.get().start({ name: 'Second' });
    v.wait();
    const [older, newer] = ['a', 'b']
      .map((side) => `tech-tycoon/2/slot1/${side}`)
      .sort((x, y) => rev(v.drawer.get(x)!) - rev(v.drawer.get(y)!)) as [string, string];
    return { ...v, older, newer };
  }
  const rev = (text: string) => Number(/"rev":(\d+)/.exec(text)![1]);

  it('falls back to the save before and says so', () => {
    const { drawer, newer } = twice();
    drawer.damage(newer);
    const v = visit(drawer);
    expect(v.phones()).toEqual(['Nightjar']);
    expect(v.get().saveNews).toMatchObject({ tone: 'warning' });
    expect(v.get().saveNews!.text).toMatch(/Moth & Lamp was damaged.*3 May at 14:05/);
    // It is whole again, so nobody has to hear it twice.
    expect(visit(drawer).get().saveNews).toBeNull();
  });

  it('is not mentioned when only the older save has it', () => {
    const { drawer, older } = twice();
    drawer.damage(older);
    const v = visit(drawer);
    expect(v.phones()).toEqual(['Second', 'Nightjar']);
    expect(v.get().saveNews).toBeNull();
  });

  it('uses a copy when that is newer than the save before', () => {
    const { drawer, newer, get } = twice();
    get().keepCopy('Before the fair');
    drawer.damage(newer);
    const v = visit(drawer);
    expect(v.phones()).toEqual(['Second', 'Nightjar']);
    expect(v.get().saveNews!.text).toMatch(/a copy from/);
  });

  it('uses the newest good copy when both saves are gone', () => {
    const { drawer, newer, older, get, wait } = twice();
    get().keepCopy('First');
    get().start({ name: 'Third' });
    wait();
    get().keepCopy('Second');
    drawer.damage(newer);
    drawer.damage(older);
    drawer.damage(
      drawer
        .keys()
        .filter((k) => k.includes('/copy/'))
        .at(-1)!,
    );
    const v = visit(drawer);
    expect(v.phones()).toEqual(['Second', 'Nightjar']);
    expect(v.slot(1).copies.filter((c) => c.damaged)).toHaveLength(1);
    expect(visit(drawer).get().saveNews).toBeNull();
  });

  it('is written again when it happens during a visit', () => {
    const { drawer, newer, ...v } = twice();
    drawer.damage(newer);
    v.keeper.follow();
    expect(visit(drawer).phones()).toEqual(['Second', 'Nightjar']);
    for (const key of drawer.keys()) drawer.remove(key);
    v.keeper.follow();
    expect(visit(drawer).phones()).toEqual(['Second', 'Nightjar']);
  });

  it('never gives a slot away while something unreadable is in it', () => {
    const { drawer, newer, older } = twice();
    drawer.kept.set(newer, 'nonsense');
    drawer.kept.set(older, '');
    for (const key of drawer.keys()) if (key.includes('/copy/')) drawer.remove(key);
    const v = visit(drawer);
    expect(v.get().company).toBeNull();
    expect(v.slot(1)).toMatchObject({ company: null, damaged: true });
    expect(v.get().saveNews!.text).toMatch(/slot 1/);
    v.get().found(kite);
    expect(v.get().slot).toBe(2);
    expect(v.get().openSlot(1)).toBe(false);
    v.get().removeSlot(1);
    expect(v.slot(1).damaged).toBe(false);
  });
});

describe('a full browser', () => {
  /** Adds enough phones to make the saves of this company large. */
  const grow = (v: ReturnType<typeof visit>, phones: number) => {
    for (let i = 0; i < phones; i++) v.get().start({ name: `Phone ${i}` });
    v.wait();
  };

  it('lets the oldest automatic copies go before it gives up a save', () => {
    const v = founded();
    for (const why of ['One', 'Two', 'Three']) {
      vi.advanceTimersByTime(6 * MINUTE);
      v.get().start({ name: why });
      v.get().keepAuto(why);
    }
    expect(v.copies()).toEqual(['Three', 'Two', 'One']);
    v.get().keepCopy('Mine');
    v.drawer.limit = v.drawer.size + 100;
    grow(v, 2);
    expect(v.get().saveFailed).toBe(false);
    expect(v.copies()).not.toContain('One');
    expect(v.copies(1, 'named')).toEqual(['Mine']);
    expect(v.get().saveNews).toMatchObject({ tone: 'note' });
    expect(visit(v.drawer).phones()).toHaveLength(6);
  });

  it('keeps all copies when letting them go would not help', () => {
    const v = founded();
    v.get().keepAuto('One');
    v.get().keepCopy('Mine');
    v.drawer.limit = v.drawer.size + 100;
    grow(v, 30);
    expect(v.get().saveFailed).toBe(true);
    expect(v.copies()).toEqual(['One']);
    expect(visit(v.drawer).phones()).toEqual(['Nightjar']);
  });

  it('does not leave a company that could not be stored', () => {
    const v = founded();
    v.get().newSlot();
    v.get().found(kite);
    v.drawer.limit = v.drawer.size;
    grow(v, 5);
    expect(v.get().openSlot(1)).toBe(false);
    expect(v.get().newSlot()).toBe(false);
    expect(v.get().company).toEqual(kite);
    expect(v.phones()).toHaveLength(5);
    expect(v.get().saveNews!.text).toMatch(/Kite Works cannot be stored right now/);
  });

  it('turns down a copy there is no room for', () => {
    const v = founded();
    v.drawer.limit = v.drawer.size + 100;
    expect(v.get().keepCopy('Mine')).toBe(false);
    expect(v.get().copySlot(1)).toBeNull();
    expect(v.get().saveNews!.text).toMatch(/no room/);
    expect(v.copies(1, 'named')).toEqual([]);
    expect(v.slot(2).company).toBeNull();
  });
});

describe('slots', () => {
  it('lists all five with what is in them', () => {
    const v = founded();
    expect(v.get().slots.map((s) => s.slot)).toEqual([1, 2, 3, 4, 5]);
    expect(v.slot(1)).toMatchObject({ company: moth, phones: 1, damaged: false });
    expect(v.slot(1).lastPlayed).toBeGreaterThan(0);
    expect(v.slot(2)).toMatchObject({ company: null, phones: 0, copies: [] });
  });

  it('founds a second company and goes back to the first', () => {
    const v = founded();
    expect(v.get().newSlot()).toBe(true);
    expect(v.get()).toMatchObject({ company: null, designs: [], slot: 0 });
    expect(v.get().stack).toEqual([{ name: 'welcome' }]);
    v.get().found(kite);
    v.get().start({ name: 'Kestrel' });
    expect(v.get().slot).toBe(2);
    // Not waiting for the autosave: opening another slot saves this one first.
    expect(v.get().openSlot(1)).toBe(true);
    expect(v.phones()).toEqual(['Nightjar']);
    expect(v.get().stack).toEqual([{ name: 'home' }]);
    expect(v.slot(2)).toMatchObject({ company: kite, phones: 1 });
    expect(visit(v.drawer).get().company).toEqual(moth);
  });

  it('comes back to a company when a new one was never founded', () => {
    const v = founded();
    v.get().newSlot();
    expect(visit(v.drawer).get().company).toEqual(moth);
  });

  it('has room for five', () => {
    const v = founded();
    for (const n of [2, 3, 4, 5]) expect(v.get().copySlot(1)).toBe(n);
    expect(v.get().slot).toBe(1);
    expect(v.get().copySlot(1)).toBeNull();
    expect(v.get().newSlot()).toBe(false);
    expect(v.get().addGame(v.get())).toBeNull();
    expect(v.get().company).toEqual(moth);
  });

  it('keeps a copied company apart from the first', () => {
    const v = founded();
    v.get().start({ name: 'Unsaved' });
    v.get().copySlot(1);
    v.get().openSlot(2);
    expect(v.phones()).toEqual(['Unsaved', 'Nightjar']);
    v.get().remove(v.get().designs[0]!.id);
    v.get().openSlot(1);
    expect(v.phones()).toEqual(['Unsaved', 'Nightjar']);
  });

  it('removes a company with its copies, and opens the one played last', () => {
    const v = founded();
    v.get().newSlot();
    v.get().found(kite);
    v.get().keepCopy('Mine');
    v.wait();
    v.get().removeSlot(2);
    expect(v.get().company).toEqual(moth);
    expect(v.slot(2)).toMatchObject({ company: null, copies: [], damaged: false });
    expect([...v.drawer.kept.values()].join()).not.toContain('Kite Works');
    v.get().removeSlot(1);
    expect(v.get()).toMatchObject({ company: null, slot: 0 });
    v.get().found(kite);
    expect(v.get().slot).toBe(1);
    expect(v.slot(1).copies).toEqual([]);
  });

  it('puts the game from a save code in a free slot and leaves settings alone', () => {
    const v = founded();
    const save: SaveData = {
      version: 1,
      company: kite,
      designs: [newPhone({ name: 'Kestrel' })],
      diary: [],
      settings: { ...v.get().settings, units: 'imperial' },
      lastSeen: 12,
    };
    expect(v.get().addGame(save)).toBe(2);
    expect(v.get()).toMatchObject({ company: kite, slot: 2, previousVisit: 12 });
    expect(v.get().settings.units).toBe('metric');
    expect(v.slot(1).company).toEqual(moth);
    const fresh = visit();
    fresh.get().addGame(save);
    expect(fresh.get().settings.units).toBe('imperial');
  });
});

describe('copies', () => {
  it('takes one at the start of a visit, but not twice of the same game', () => {
    const v = founded();
    vi.advanceTimersByTime(6 * MINUTE);
    expect(visit(v.drawer).copies(1)).toEqual(['Start of a visit']);
    vi.advanceTimersByTime(6 * MINUTE);
    expect(visit(v.drawer).copies(1)).toEqual(['Start of a visit']);
  });

  it('keeps the last three, at least five minutes apart', () => {
    const v = founded();
    const moment = (why: string, minutes: number) => {
      vi.advanceTimersByTime(minutes * MINUTE);
      v.get().start({ name: why });
      v.get().keepAuto(why);
    };
    moment('One', 0);
    moment('Too soon', 4);
    expect(v.copies()).toEqual(['One']);
    moment('Two', 2);
    moment('Three', 6);
    moment('Four', 6);
    expect(v.copies()).toEqual(['Four', 'Three', 'Two']);
  });

  it('still counts three when the clock was wrong', () => {
    const v = founded();
    for (const [i, why] of ['One', 'Two', 'Three'].entries()) {
      vi.setSystemTime(new Date(`2031-01-0${i + 1}`));
      v.get().start({ name: why });
      v.get().keepAuto(why);
    }
    vi.setSystemTime(new Date('2026-05-04'));
    v.get().start({ name: 'Four' });
    v.get().keepAuto('Four');
    expect(v.copies()).toEqual(['Four', 'Three', 'Two']);
  });

  it('keeps three named copies and asks which one a fourth replaces', () => {
    const v = founded();
    for (const name of ['A', 'B', 'C']) expect(v.get().keepCopy(name)).toBe(true);
    expect(v.get().keepCopy('D')).toBe(false);
    expect(v.copies(1, 'named')).toEqual(['C', 'B', 'A']);
    const b = v.slot(1).copies.find((c) => c.name === 'B')!;
    expect(v.get().keepCopy('D', b.id)).toBe(true);
    expect(v.copies(1, 'named')).toEqual(['D', 'C', 'A']);
    expect(visit(v.drawer).copies(1, 'named')).toEqual(['D', 'C', 'A']);
  });

  it('goes back to a copy, and keeps the game as it was', () => {
    const v = founded();
    v.get().keepCopy('One phone');
    v.get().start({ name: 'Second' });
    const [copy] = v.slot(1).copies;
    expect(v.get().restoreCopy(1, copy!.id)).toBe(true);
    expect(v.phones()).toEqual(['Nightjar']);
    expect(v.get().stack).toEqual([{ name: 'home' }]);
    expect(v.copies()).toEqual(['Before going back']);
    const back = v.slot(1).copies.find((c) => c.kind === 'auto')!;
    v.get().restoreCopy(1, back.id);
    expect(v.phones()).toEqual(['Second', 'Nightjar']);
    expect(visit(v.drawer).phones()).toEqual(['Second', 'Nightjar']);
  });

  it('opens another slot when its copy is asked for', () => {
    const v = founded();
    v.get().keepCopy('One phone');
    const { id } = v.slot(1).copies[0]!;
    v.get().newSlot();
    v.get().found(kite);
    v.get().restoreCopy(1, id);
    expect(v.get()).toMatchObject({ company: moth, slot: 1 });
  });

  it('says so when a copy is damaged, and changes nothing', () => {
    const v = founded();
    v.get().keepCopy('One phone');
    const { id } = v.slot(1).copies[0]!;
    v.get().start({ name: 'Second' });
    v.drawer.damage(`tech-tycoon/2/slot1/copy/${id}`);
    expect(v.get().restoreCopy(1, id)).toBe(false);
    expect(v.get().saveNews!.text).toMatch(/damaged/);
    expect(v.phones()).toEqual(['Second', 'Nightjar']);
  });

  it('deletes a copy for good', () => {
    const v = founded();
    v.get().keepCopy('A');
    v.get().removeCopy(1, v.slot(1).copies[0]!.id);
    expect(visit(v.drawer).copies(1, 'named')).toEqual([]);
    v.get().start({ name: 'Second' });
    v.wait();
    expect(visit(v.drawer).phones()).toEqual(['Second', 'Nightjar']);
  });
});

describe('two tabs on one company', () => {
  function tabs() {
    const one = founded();
    const two = visit(one.drawer);
    return { one, two };
  }

  it('follows the other tab when nothing was changed here', () => {
    const { one, two } = tabs();
    two.get().go({ name: 'design', id: two.get().designs[0]!.id });
    one.get().start({ name: 'Second' });
    one.wait();
    two.keeper.follow();
    expect(two.phones()).toEqual(['Second', 'Nightjar']);
    expect(two.get().stack.at(-1)!.name).toBe('design');
    expect(two.get().clash).toBeNull();
    two.get().start({ name: 'Third' });
    two.wait();
    one.keeper.follow();
    expect(one.phones()).toEqual(['Third', 'Second', 'Nightjar']);
    expect(one.get().clash).toBeNull();
  });

  /** Both tabs added a phone, and the first one saved. */
  function both() {
    const { one, two } = tabs();
    one.get().start({ name: 'From one' });
    two.get().start({ name: 'From two' });
    one.keeper.hide();
    two.keeper.hide();
    return { one, two };
  }

  it('asks when both were changed, and writes over neither', () => {
    const { one, two } = both();
    expect(two.get().clash).toMatchObject({
      slot: 1,
      where: 'tab',
      mine: { company: 'Moth & Lamp', phones: 2 },
      theirs: { company: 'Moth & Lamp', phones: 2 },
      roomForBoth: true,
    });
    // Closing the page now loses nothing: one side is the save, the other a copy.
    const later = visit(one.drawer);
    expect(later.phones()).toEqual(['From one', 'Nightjar']);
    const copy = later.slot(1).copies.find((c) => c.name === 'Changes from another tab')!;
    later.get().restoreCopy(1, copy.id);
    expect(later.phones()).toEqual(['From two', 'Nightjar']);
  });

  it('keeps ours, and theirs as a copy', () => {
    const { one, two } = both();
    expect(two.get().settleClash('mine')).toBe(true);
    expect(two.get().clash).toBeNull();
    expect(two.phones()).toEqual(['From two', 'Nightjar']);
    expect(two.copies()).toContain('The version you did not choose');
    expect(two.copies()).not.toContain('Changes from another tab');
    one.keeper.follow();
    expect(one.phones()).toEqual(['From two', 'Nightjar']);
    const copy = one.slot(1).copies.find((c) => c.name === 'The version you did not choose')!;
    one.get().restoreCopy(1, copy.id);
    expect(one.phones()).toEqual(['From one', 'Nightjar']);
  });

  it('takes theirs with everything they saved since, and ours as a copy', () => {
    const { one, two } = both();
    one.get().start({ name: 'Later' });
    one.wait();
    expect(two.get().settleClash('theirs')).toBe(true);
    expect(two.phones()).toEqual(['Later', 'From one', 'Nightjar']);
    expect(two.copies()).toContain('Changes from another tab');
    expect(visit(one.drawer).phones()).toEqual(['Later', 'From one', 'Nightjar']);
  });

  it('keeps both in two slots', () => {
    const { one, two } = both();
    expect(two.get().settleClash('both')).toBe(true);
    expect(two.get().slot).toBe(2);
    expect(two.phones()).toEqual(['From two', 'Nightjar']);
    one.keeper.follow();
    expect(one.get().slot).toBe(1);
    expect(one.phones()).toEqual(['From one', 'Nightjar']);
    two.get().openSlot(1);
    expect(two.phones()).toEqual(['From one', 'Nightjar']);
  });

  it('asks again after "later", with the latest changes set aside', () => {
    const { two } = both();
    two.get().settleClash('later');
    expect(two.get().clash).toBeNull();
    expect(two.get().openSlot(2)).toBe(false);
    two.get().start({ name: 'More' });
    two.wait();
    expect(two.get().clash).toMatchObject({ mine: { phones: 3 } });
    expect(two.copies().filter((name) => name === 'Changes from another tab')).toHaveLength(1);
    two.get().settleClash('mine');
    expect(visit(two.drawer).phones()).toEqual(['More', 'From two', 'Nightjar']);
  });

  it('leaves a company that was removed in the other tab', () => {
    const { one, two } = tabs();
    one.get().removeSlot(1);
    two.keeper.follow();
    expect(two.get()).toMatchObject({ company: null, slot: 0 });
    expect(two.get().saveNews!.text).toMatch(/removed in another tab/);
  });

  it('keeps a company that was removed there but changed here', () => {
    const { one, two } = tabs();
    two.get().start({ name: 'Second' });
    one.get().removeSlot(1);
    two.wait();
    expect(two.get().clash).toBeNull();
    expect(visit(one.drawer).phones()).toEqual(['Second', 'Nightjar']);
  });

  it('copies nothing into a slot that was emptied in the other tab', () => {
    const { one, two } = tabs();
    one.get().removeSlot(1);
    // What is on screen is what the player wants to keep, so the company comes back with it.
    expect(two.get().keepCopy('Mine')).toBe(true);
    expect(visit(one.drawer).slot(1)).toMatchObject({ company: moth, phones: 1 });
  });

  it('lets two tabs play two companies', () => {
    const { one, two } = tabs();
    two.get().newSlot();
    two.get().found(kite);
    one.get().start({ name: 'Second' });
    one.wait();
    one.keeper.follow();
    two.keeper.follow();
    expect(one.get().company).toEqual(moth);
    expect(two.get().company).toEqual(kite);
    expect(one.slot(2).company).toEqual(kite);
    expect(two.slot(1).phones).toBe(2);
  });
});
