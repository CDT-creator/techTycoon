import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FakeDrawer, FakePrivateStore } from './fakes';
import { Shelf, SLOTS } from './shelf';
import { openGame } from './store';

/**
 * Two tabs on one device and a second device, used in every kind of order. Whenever
 * the game asks, both versions are kept, so at the end every phone has to be somewhere.
 */
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(new Date('2026-05-03T14:05:00'));
});
afterEach(() => vi.useRealTimers());

/** The same numbers every time, so a failure can be looked at again. */
function dice(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function open(drawer: FakeDrawer, store: FakePrivateStore) {
  const { useGame, keeper } = openGame(drawer);
  keeper.connect(store);
  const { sync } = keeper as unknown as { sync: { now(): Promise<void> } };
  return {
    drawer,
    keeper,
    get: useGame.getState,
    sent: async () => {
      await sync.now();
      await sync.now();
    },
  };
}
type Tab = ReturnType<typeof open>;

/** False when there was no slot left to keep both. */
function keepBoth(tab: Tab): boolean {
  if (!tab.get().clash) return true;
  return tab.get().settleClash('both');
}

/** Returns the phones that were made and those that every device ends up with. */
async function play(seed: number) {
  const roll = dice(seed);
  const store = new FakePrivateStore();
  const [phone, tablet] = [new FakeDrawer(), new FakeDrawer()];
  const tabs = [open(phone, store), open(phone, store), open(tablet, store)];
  const made: string[] = [];
  const makePhone = (tab: Tab) => {
    made.push(`Phone ${made.length}`);
    tab.get().start({ name: made.at(-1) });
  };
  for (let turn = 0; turn < 30; turn++) {
    const at = Math.floor(roll() * tabs.length);
    const tab = tabs[at]!;
    vi.advanceTimersByTime(roll() * 100_000);
    if (roll() < 0.6) for (const t of tabs) if (t.drawer === tab.drawer) t.keeper.follow();
    if (!keepBoth(tab)) return null;
    const what = roll();
    if (!tab.get().company)
      tab
        .get()
        .found({ founder: 'Zoë', name: `Company ${turn}`, logo: 'orbit', colour: '#112233' });
    else if (what < 0.5) makePhone(tab);
    else if (what < 0.65) tab.keeper.hide();
    else if (what < 0.8) tab.keeper.show();
    else if (what < 0.85) tab.get().openSlot(1 + Math.floor(roll() * 5));
    else {
      // The page is closed properly and opened again.
      tab.keeper.hide();
      if (!keepBoth(tab)) return null;
      await tab.sent();
      if (!keepBoth(tab)) return null;
      await tab.sent();
      if (!tab.get().clash) tabs[at] = open(tab.drawer, store);
    }
    if (roll() < 0.4) await tabs[at]!.sent();
    // A sixth company has nowhere to go, and the player is told.
    if (tabs[at]!.get().company && !tabs[at]!.get().slot) return null;
  }
  for (let round = 0; round < 6; round++)
    for (const tab of tabs) {
      tab.keeper.show();
      await tab.sent();
      for (const slot of SLOTS) {
        if (tab.get().slots[slot - 1]!.twoVersions) tab.get().openSlot(slot);
        if (!keepBoth(tab)) return null;
      }
      tab.keeper.hide();
      await tab.sent();
    }
  const kept = [phone, tablet].map((drawer) => {
    const games = SLOTS.map((slot) => new Shelf(drawer).read(slot)?.game);
    return new Set(games.flatMap((g) => g?.designs.map((d) => d.name) ?? []));
  });
  return made.filter((name) => kept.some((names) => !names.has(name)));
}

it('loses no phone, whatever the order', async () => {
  let played = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const lost = await play(seed * 104_729);
    if (!lost) continue;
    played++;
    expect(lost, `seed ${seed}`).toEqual([]);
  }
  expect(played).toBeGreaterThan(7);
}, 30_000);
