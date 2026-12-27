import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Company } from '../design/types';
import { FakeDrawer, FakePrivateStore } from './fakes';
import { openGame } from './store';

const MINUTE = 60_000;
const moth: Company = { founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' };
const kite: Company = { founder: 'Ada', name: 'Kite Works', logo: 'monogram', colour: '#2244aa' };

let store: FakePrivateStore;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(new Date('2026-05-03T14:05:00'));
  store = new FakePrivateStore();
});
afterEach(() => vi.useRealTimers());

/** Lets the packing finish, which happens outside the pretend clock. */
async function settle(keeper: ReturnType<typeof openGame>['keeper']) {
  for (let i = 0; i < 3; i++) await syncOf(keeper)?.now();
}
const syncOf = (keeper: object) => (keeper as { sync: { now(): Promise<void> } | null }).sync;

/** A device: its own browser storage and a place in the player's private store. */
async function device(drawer = new FakeDrawer(), connected = true) {
  const { useGame, keeper } = openGame(drawer);
  const get = useGame.getState;
  const d = {
    drawer,
    keeper,
    get,
    phones: () => get().designs.map((p) => p.name),
    names: () => get().slots.map((s) => s.company?.name ?? null),
    copies: (n = 1) => get().slots[n - 1]!.copies.map((c) => c.name),
    /** Saves here and in the private store. */
    save: async () => {
      keeper.hide();
      await settle(keeper);
    },
    connect: async () => {
      keeper.connect(store);
      await settle(keeper);
    },
    /** The player picks this device up again. */
    look: async () => {
      keeper.show();
      await settle(keeper);
    },
    make: (name: string) => get().start({ name }),
  };
  if (connected) await d.connect();
  return d;
}
async function founded(company = moth, phone = 'Nightjar') {
  const d = await device();
  d.get().found(company);
  d.make(phone);
  await d.save();
  return d;
}

describe('the private store', () => {
  it('brings the company to another device', async () => {
    const one = await founded();
    expect(one.get().cloud).toBe('on');
    const two = await device();
    expect(two.phones()).toEqual(['Nightjar']);
    expect(two.get()).toMatchObject({ slot: 1, stack: [{ name: 'home' }], clash: null });
    expect(two.get().company).toEqual(moth);
  });

  it('is only written to when something changed', async () => {
    const one = await founded();
    const count = store.saved.length;
    await one.save();
    await one.look();
    const two = await device(one.drawer);
    await two.look();
    expect(store.saved.slice(count).filter((id) => !id.endsWith('-copies'))).toEqual([]);
  });

  it('carries on where the other device stopped', async () => {
    const one = await founded();
    const two = await device();
    two.make('Second');
    await two.save();
    await one.look();
    expect(one.phones()).toEqual(['Second', 'Nightjar']);
    expect(one.get().saveNews).toMatchObject({ tone: 'note' });
    one.make('Third');
    await one.save();
    await two.look();
    expect(two.phones()).toEqual(['Third', 'Second', 'Nightjar']);
    expect([one.get().clash, two.get().clash]).toEqual([null, null]);
  });

  it('saves without being told, a few seconds after a change', async () => {
    const one = await founded();
    const count = store.saved.length;
    one.make('Second');
    vi.advanceTimersByTime(1000);
    expect(store.saved).toHaveLength(count);
    vi.advanceTimersByTime(10_000);
    await settle(one.keeper);
    expect((await device()).phones()).toEqual(['Second', 'Nightjar']);
  });

  it('replaces a browser that keeps nothing between visits', async () => {
    const one = await device(new FakeDrawer(false));
    one.get().found(moth);
    one.get().keepCopy('First day');
    one.get().setSettings({ units: 'imperial' });
    await one.save();
    expect(one.get().saveFailed).toBe(false);
    const again = await device(new FakeDrawer(false));
    expect(again.get().company).toEqual(moth);
    expect(again.get().settings.units).toBe('imperial');
    expect(again.copies()).toContain('First day');
  });

  it('leaves each device its own settings', async () => {
    const one = await founded();
    one.get().setSettings({ units: 'imperial' });
    await one.save();
    const two = await device(new FakeDrawer(), false);
    two.get().setSettings({ quality: 'low' });
    two.keeper.hide();
    await two.connect();
    expect(two.get().settings).toMatchObject({ units: 'metric', quality: 'low' });
  });
});

describe('when both devices changed the company', () => {
  async function apart() {
    const one = await founded();
    const two = await device();
    one.make('From one');
    two.make('From two');
    await one.save();
    vi.advanceTimersByTime(MINUTE);
    await two.save();
    return { one, two };
  }

  it('asks, and changes nothing on either side until then', async () => {
    const { one, two } = await apart();
    expect(two.get().clash).toMatchObject({
      where: 'device',
      mine: { phones: 2 },
      theirs: { phones: 2 },
      roomForBoth: true,
    });
    expect(two.phones()).toEqual(['From two', 'Nightjar']);
    await one.look();
    expect(one.phones()).toEqual(['From one', 'Nightjar']);
    // Asked again on the next visit when the page was closed without an answer.
    const later = await device(two.drawer);
    expect(later.phones()).toEqual(['From two', 'Nightjar']);
    expect(later.get().clash).not.toBeNull();
  });

  it('keeps ours everywhere, with theirs as a copy', async () => {
    const { one, two } = await apart();
    expect(two.get().settleClash('mine')).toBe(true);
    await two.save();
    await one.look();
    expect(one.get().clash).toBeNull();
    expect(one.phones()).toEqual(['From two', 'Nightjar']);
    expect(one.copies()).toContain('The version you did not choose');
  });

  it('takes theirs everywhere, with ours as a copy', async () => {
    const { one, two } = await apart();
    expect(two.get().settleClash('theirs')).toBe(true);
    await two.save();
    await one.look();
    for (const d of [one, two]) {
      expect(d.phones()).toEqual(['From one', 'Nightjar']);
      const copy = d.get().slots[0]!.copies.find((c) => /did not choose/.test(c.name))!;
      expect(copy.phones).toBe(2);
    }
  });

  it('keeps both in two slots', async () => {
    const { one, two } = await apart();
    two.get().settleClash('both');
    await two.save();
    await one.look();
    expect(one.names().slice(0, 3)).toEqual(['Moth & Lamp', 'Moth & Lamp', null]);
    expect(one.phones()).toEqual(['From one', 'Nightjar']);
    one.get().openSlot(2);
    expect(one.phones()).toEqual(['From two', 'Nightjar']);
  });

  it('looks again when another tab changed the slot just before the answer', async () => {
    const { two } = await apart();
    const tab = await device(two.drawer, false);
    tab.get().removeSlot(1);
    expect(two.get().settleClash('theirs')).toBe(false);
    expect(two.get().company).toBeNull();
  });

  it('does not nag after "later", but marks the slot', async () => {
    const { two } = await apart();
    two.get().settleClash('later');
    two.make('More');
    await two.save();
    expect(two.get().clash).toBeNull();
    expect(two.get().slots[0]!.twoVersions).toBe(true);
    two.get().openSlot(1);
    expect(two.get().clash).toMatchObject({ mine: { phones: 3 } });
  });

  it('asks about another slot once that is opened', async () => {
    const { two } = await apart();
    const later = await device(two.drawer, false);
    later.get().newSlot();
    later.get().found(kite);
    await later.connect();
    expect(later.get().clash).toBeNull();
    expect(later.get().slots[0]!.twoVersions).toBe(true);
    later.get().openSlot(1);
    expect(later.get().clash).toMatchObject({ slot: 1, where: 'device' });
  });
});

describe('two companies in the same slot', () => {
  it('gives ours another slot and loses neither', async () => {
    await founded();
    const two = await device(new FakeDrawer(), false);
    two.get().found(kite);
    two.make('Kestrel');
    two.get().keepCopy('Mine');
    await two.connect();
    expect(two.names().slice(0, 3)).toEqual(['Moth & Lamp', 'Kite Works', null]);
    expect(two.get()).toMatchObject({ slot: 2, company: kite, clash: null });
    expect(two.phones()).toEqual(['Kestrel']);
    expect(two.copies(2)).toEqual(['Mine']);
    two.make('Hobby');
    await two.save();
    const three = await device();
    expect(three.names().slice(0, 3)).toEqual(['Moth & Lamp', 'Kite Works', null]);
    expect(three.get().slots[1]!.phones).toBe(2);
  });

  it('takes along what another tab saved before the move', async () => {
    await founded();
    const drawer = new FakeDrawer();
    const one = await device(drawer, false);
    one.get().found(kite);
    one.keeper.saveNow();
    const two = await device(drawer, false);
    two.make('From the other tab');
    two.keeper.saveNow();
    // Tab one has not looked since, and is the one that moves the company.
    await one.connect();
    one.make('Kestrel');
    await one.save();
    expect(one.get().slot).toBe(2);
    expect(one.phones()).toEqual(['Kestrel', 'From the other tab']);
    two.keeper.follow();
    expect(two.get()).toMatchObject({ slot: 2, company: kite, clash: null });
    expect(two.phones()).toEqual(['Kestrel', 'From the other tab']);
  });

  it('asks when all five slots are taken', async () => {
    const one = await founded();
    for (const _ of [2, 3, 4, 5]) one.get().copySlot(1);
    await one.save();
    const two = await device(new FakeDrawer(), false);
    two.get().found(kite);
    await two.connect();
    expect(two.get().clash).toMatchObject({
      mine: { company: 'Kite Works' },
      theirs: { company: 'Moth & Lamp' },
      roomForBoth: false,
    });
    expect(two.get().company).toEqual(kite);
    expect(two.get().settleClash('both')).toBe(false);
    expect(two.get().settleClash('theirs')).toBe(true);
    expect(two.copies()).toEqual(['The version you did not choose']);
  });
});

describe('removing', () => {
  it('removes a company on the other device too', async () => {
    const one = await founded();
    one.get().keepCopy('Mine');
    await one.save();
    const two = await device();
    expect(two.copies()).toContain('Mine');
    one.get().removeSlot(1);
    await one.save();
    await two.look();
    expect(two.get()).toMatchObject({ company: null, slot: 0 });
    expect(two.copies()).toEqual([]);
    expect(two.get().saveNews!.text).toMatch(/another device/);
    // And neither it nor its copies come back with the next company.
    two.get().found(kite);
    await two.save();
    await one.look();
    expect(one.get().slots[0]).toMatchObject({ company: kite, phones: 0 });
    expect(one.copies()).not.toContain('Mine');
  });

  it('keeps a company that the other device played on', async () => {
    const one = await founded();
    const two = await device();
    two.make('Second');
    two.keeper.saveNow();
    one.get().removeSlot(1);
    await one.save();
    await two.save();
    expect(two.phones()).toEqual(['Second', 'Nightjar']);
    await one.look();
    expect(one.phones()).toEqual(['Second', 'Nightjar']);
  });

  it('never takes an empty store for a removed company', async () => {
    const one = await founded();
    store.docs.clear();
    await one.look();
    expect(one.phones()).toEqual(['Nightjar']);
    expect(store.docs.has('slot-1')).toBe(true);
  });

  it('deletes a named copy on both, and lets the limit be exceeded rather than lose one', async () => {
    const one = await founded();
    const two = await device();
    for (const n of ['A', 'B', 'C']) one.get().keepCopy(n);
    for (const n of ['D', 'E']) two.get().keepCopy(n);
    await one.save();
    await two.save();
    await one.look();
    const named = (d: typeof one) =>
      d
        .get()
        .slots[0]!.copies.filter((c) => c.kind === 'named')
        .map((c) => c.name)
        .sort();
    expect(named(one)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(one.get().keepCopy('F')).toBe(false);
    one.get().removeCopy(1, one.get().slots[0]!.copies.find((c) => c.name === 'D')!.id);
    await one.save();
    await two.look();
    expect(named(two)).toEqual(['A', 'B', 'C', 'E']);
    await two.save();
    await one.look();
    expect(named(one)).toEqual(['A', 'B', 'C', 'E']);
  });
});

describe('trouble with the store', () => {
  it('plays the same without one', async () => {
    const one = await device(new FakeDrawer(), false);
    one.keeper.connect(null);
    one.get().found(moth);
    one.keeper.saveNow();
    expect(one.get()).toMatchObject({ cloud: 'off', saveFailed: false, slot: 1 });
  });

  it('waits for a certain answer before it sends or takes anything', async () => {
    const one = await founded();
    const before = new Map(store.docs);
    store.mood = 'unsure';
    const two = await device(new FakeDrawer(), false);
    two.get().found(kite);
    await two.connect();
    expect(two.get().cloud).toBe('trouble');
    expect(store.docs).toEqual(before);
    store.mood = 'works';
    vi.advanceTimersByTime(MINUTE);
    await settle(two.keeper);
    expect(two.get().cloud).toBe('on');
    expect(two.names().slice(0, 2)).toEqual(['Moth & Lamp', 'Kite Works']);
    expect(one.get().company).toEqual(moth);
  });

  it('keeps trying after a lost connection', async () => {
    const one = await founded();
    store.mood = 'away';
    one.make('Second');
    await one.save();
    expect(one.get()).toMatchObject({ cloud: 'trouble', saveFailed: false });
    store.mood = 'works';
    vi.advanceTimersByTime(MINUTE);
    await settle(one.keeper);
    expect((await device()).phones()).toEqual(['Second', 'Nightjar']);
  });

  it('says that nothing is kept when the store closes and the browser keeps nothing', async () => {
    const one = await device(new FakeDrawer(false));
    one.get().found(moth);
    await one.save();
    store.mood = 'closed';
    one.make('Second');
    await one.save();
    expect(one.get()).toMatchObject({ cloud: 'off', saveFailed: true });
  });

  it('mends a damaged document from this device, or from the copies there', async () => {
    const one = await founded();
    one.get().keepCopy('Mine');
    await one.save();
    const doc = store.docs.get('slot-1')!;
    store.docs.set('slot-1', { ...doc, record: `${String(doc.record).slice(0, -20)}` });
    const two = await device();
    expect(two.phones()).toEqual(['Nightjar']);
    expect(two.get().saveNews!.text).toMatch(/damaged/);
    await one.look();
    expect(one.phones()).toEqual(['Nightjar']);
    expect((await device()).get().saveNews).toBeNull();
  });

  it('repairs a damaged browser from the store', async () => {
    const one = await founded();
    for (const key of one.drawer.keys()) if (key.includes('slot1')) one.drawer.damage(key);
    const again = await device(one.drawer);
    expect(again.phones()).toEqual(['Nightjar']);
  });

  it('leaves documents from a newer game alone', async () => {
    const one = await founded();
    const newer = { form: 2, something: 'else' };
    store.docs.set('slot-1', newer);
    one.make('Second');
    await one.save();
    await one.look();
    expect(store.docs.get('slot-1')).toEqual(newer);
    expect(one.phones()).toEqual(['Second', 'Nightjar']);
  });

  it('fits a large company in one document', async () => {
    const one = await founded();
    for (let i = 0; i < 150; i++) one.make(`Phone ${i}`);
    one.get().keepCopy('Large');
    await one.save();
    expect(one.get().cloud).toBe('on');
    expect((await device()).phones()).toHaveLength(151);
  });
});
