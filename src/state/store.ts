import { create } from 'zustand';
import { touch, type Touch } from '../app/touch';
import { drawnToday, freedomOf, mayScrap, ontoShelves, productOf } from '../business/standing';
import { withoutStrayClaims } from '../business/trials/claims/kinds';
import { newPhone } from '../design/defaults';
import type { PhoneDesign } from '../design/types';
import { decisionsOf } from './business';
import { browserDrawer, type Drawer } from './drawer';
import { Keeper } from './keeper';
import { sequelName } from './naming';
import { findPrivateStore, mayHavePrivateStore } from './privateStore';
import { ROOT, Shelf } from './shelf';
import { asDraft, breaksSeal, inkBetween, joinInk, type Step, withoutInk } from './steps';
import type { GameState, Screen } from './types';

export { defaultSettings } from './save';
export { BEFORE_ORDER, NAMED_COPIES } from './shelf';
export type {
  Clash,
  Cloud,
  CopyInfo,
  DiaryEntry,
  Game,
  GameState,
  Keep,
  SaveData,
  SaveNews,
  Screen,
  Settings,
  Side,
  SlotInfo,
} from './types';

const HISTORY = 60;
const DIARY = 80;
/** Milliseconds between two changes that still belong together. */
const QUICK = 1000;

/** One running game on top of a drawer. The app has one; tests make several, like tabs. */
export function openGame(drawer: Drawer, lastTouch: Touch = touch) {
  const keeper = new Keeper(new Shelf(drawer));
  let lastGroup = '';
  let lastEdit = 0;

  const useGame = create<GameState>()((set, get) => {
    const find = (id: string) => get().designs.find((d) => d.id === id);
    const swap = (design: PhoneDesign) =>
      get().designs.map((d) => (d.id === design.id ? design : d));

    /** A signed phone that is open again. In a company with a calendar it goes on from today's shelves. */
    const reopened = (design: PhoneDesign) => {
      const { business } = get();
      const draft = asDraft(design);
      return business ? ontoShelves(draft, business) : draft;
    };

    const step = (from: 'past' | 'future', to: 'past' | 'future') => {
      const s = get();
      const target = s[from].at(-1);
      const current = target && find(target.design.id);
      if (!current) return;
      lastGroup = '';
      const { design, wrote, erased } = target;
      set({
        designs: swap(design),
        diary: withoutInk(s.diary, target),
        [from]: s[from].slice(0, -1),
        // The way back writes what this step takes out.
        [to]: [...s[to], { design: current, wrote: erased, erased: wrote }],
      });
    };

    /** Signing off or reopening closes the chapter: undo does not reach across it. */
    const turnPage = (design: PhoneDesign, text: string, updatedAt = Date.now()) => {
      set({ designs: swap({ ...design, updatedAt }), past: [], future: [] });
      get().note(`stage:${design.id}`, text, design.id);
    };

    /** The same thing changed again at once, or by the finger that is still on it. */
    const carriesOn = (group: string | undefined, now: number) =>
      !!group &&
      group === lastGroup &&
      (now - lastEdit < QUICK || (lastTouch.began <= lastEdit && now - lastTouch.ended < QUICK));

    return {
      version: 1,
      lastSeen: Date.now(),
      saveFailed: false,
      clash: null,
      cloud: 'off',

      go: (screen) =>
        set((s) => ({ stack: [...s.stack, screen], ...freshHistory(s.past, s.future, screen) })),
      replace: (screen) =>
        set((s) => ({
          stack: [...s.stack.slice(0, -1), screen],
          ...freshHistory(s.past, s.future, screen),
        })),
      back: () => set((s) => (s.stack.length > 1 ? { stack: s.stack.slice(0, -1) } : {})),

      found: (company) => {
        set({ company, stack: [{ name: 'home' }] });
        get().note('company', `Founded ${company.name}`);
        keeper.saveNow();
      },
      setCompany: (change) => {
        const { company } = get();
        if (!company) return;
        const next = { ...company, ...change };
        if (JSON.stringify(next) === JSON.stringify(company)) return;
        set({ company: next });
        if (next.name !== company.name)
          get().note('company:name', `Renamed ${company.name} to ${next.name}`);
      },
      setSettings: (settings) => set((s) => ({ settings: { ...s.settings, ...settings } })),

      start: (over, wholeYear) => {
        const { business } = get();
        const fresh = asDraft(newPhone(over));
        const design = business && !wholeYear ? drawnToday(fresh, business) : fresh;
        set((s) => ({ designs: [design, ...s.designs] }));
        get().note(`new:${design.id}`, `Started designing ${design.name}`, design.id);
        get().go({ name: 'design', id: design.id });
        return design.id;
      },

      edit: (id, change, group, note) => {
        const before = find(id);
        if (!before) return;
        // A line on the box about a part that goes away goes with it, and undo brings both back.
        const changed = withoutStrayClaims(change(before));
        if (changed === before) return;
        const freedom = freedomOf(before, get().business);
        if (freedom === 'none' || (freedom === 'box' && breaksSeal(before, changed))) return;
        const now = Date.now();
        const joined = carriesOn(group, now);
        lastGroup = group ?? '';
        lastEdit = now;
        const { diary, past } = get();
        const opened = before.stage === 'locked' && breaksSeal(before, changed);
        const next = { ...changed, stage: before.stage, updatedAt: now };
        set({ designs: swap(opened ? reopened(next) : next) });
        if (opened) get().note(`stage:${id}`, `Reopened the design of ${before.name}`, id);
        if (note) get().note(`${id}:${group ?? note}`, note, id);
        const ink = inkBetween(diary, get().diary);
        const last = joined && past.at(-1);
        set({
          past: last
            ? [...past.slice(0, -1), { design: last.design, ...joinInk(last, ink) }]
            : [...past, { design: before, ...ink }].slice(-HISTORY),
          future: [],
        });
      },
      undo: () => step('past', 'future'),
      redo: () => step('future', 'past'),

      lock: (id, signature) => {
        const d = find(id);
        if (!d || d.stage === 'locked') return;
        const line = signature ? { signature } : {};
        const signedAt = Date.now();
        const signed: PhoneDesign = { ...d, stage: 'locked', signedAt, ...line };
        turnPage(signed, `Signed off the design of ${d.name}`, signedAt);
        keeper.keepAuto(`Signed off ${d.name}`);
      },
      unlock: (id) => {
        const d = find(id);
        if (d?.stage !== 'locked' || freedomOf(d, get().business) !== 'all') return;
        turnPage(reopened(d), `Reopened the design of ${d.name}`);
      },

      duplicate: (id) => {
        const from = find(id);
        if (!from) return null;
        const { id: newId, createdAt, updatedAt } = newPhone();
        const name = sequelName(from.name, get().designs);
        const same = asDraft({ ...structuredClone(from), id: newId, createdAt, updatedAt, name });
        const { business } = get();
        if (productOf(business, id)) same.after = id;
        // The next model is drawn from today's shelves, but a concept stays a concept.
        const copy = business && from.day ? drawnToday(same, business) : same;
        set((s) => ({ designs: [copy, ...s.designs] }));
        get().note(`new:${newId}`, `Made a copy of ${from.name}`, newId);
        return newId;
      },
      remove: (id) => {
        const d = find(id);
        if (!d || !mayScrap(d, get().business)) return;
        keeper.keepAuto(`Before scrapping ${d.name}`);
        set((s) => ({
          designs: s.designs.filter((x) => x.id !== id),
          past: s.past.filter((step) => step.design.id !== id),
          future: s.future.filter((step) => step.design.id !== id),
          stack: without(s.stack, id),
        }));
        get().note(`gone:${id}`, `Scrapped ${d.name}`);
      },
      restore: (design) => {
        // Nothing takes the place of a phone that is on the bench or was sold.
        const now = find(design.id);
        if (now && !mayScrap(now, get().business)) return;
        set((s) => ({ designs: [design, ...s.designs.filter((d) => d.id !== design.id)] }));
      },

      note: (key, text, designId) =>
        set((s) => ({
          diary: [
            { at: Date.now(), key, text, ...(designId ? { designId } : {}) },
            ...s.diary.filter((e) => e.key !== key),
          ].slice(0, DIARY),
        })),

      ...decisionsOf(set, get, keeper),
      // Last, so that what was saved goes over what a new game begins with.
      ...keeper.begin(),

      saveNow: () => keeper.saveNow(),
      openSlot: (slot) => keeper.openSlot(slot),
      newSlot: () => keeper.newSlot(),
      copySlot: (slot) => keeper.copySlot(slot),
      removeSlot: (slot) => keeper.removeSlot(slot),
      saveOf: (slot) => keeper.saveOf(slot),
      addGame: (save) => keeper.addGame(save),
      keepCopy: (name, replaces) => keeper.keepCopy(name, replaces),
      keepAuto: (why, must) => keeper.keepAuto(why, must),
      restoreCopy: (slot, id) => keeper.restoreCopy(slot, id),
      removeCopy: (slot, id) => keeper.removeCopy(slot, id),
      settleClash: (keep) => keeper.settleClash(keep),
      newsRead: () => set({ saveNews: null }),
    };
  });
  keeper.attach(useGame);
  return { useGame, keeper };
}

/** Undo steps belong to one design. They are dropped when another opens, and wait at home. */
function freshHistory(past: Step[], future: Step[], next: Screen) {
  const others = 'id' in next && [...past, ...future].some(({ design }) => design.id !== next.id);
  return others ? { past: [], future: [] } : {};
}

/** The screens that are left once a phone is gone. */
function without(stack: Screen[], id: string): Screen[] {
  const left = stack.flatMap((s): Screen[] => {
    if ('id' in s) return s.id === id ? [] : [s];
    if (!('ids' in s) || !s.ids.includes(id)) return [s];
    const ids = s.ids.filter((other) => other !== id);
    return ids.length ? [{ ...s, ids }] : [];
  });
  return left.length ? left : [{ name: 'home' }];
}

const inPage = typeof document !== 'undefined';
const { useGame, keeper } = openGame(browserDrawer());
export { useGame };

if (inPage) {
  document.addEventListener('visibilitychange', () =>
    document.hidden ? keeper.hide() : keeper.show(),
  );
  // Phones do not always say that a page is hidden before they close it.
  addEventListener('pagehide', () => keeper.hide());
  // Another tab saves in several steps, so look once they are all there.
  let look: ReturnType<typeof setTimeout> | undefined;
  addEventListener('storage', (e) => {
    if (e.key === null || e.key.startsWith(ROOT)) look ??= setTimeout(lookAgain, 50);
  });
  const lookAgain = () => {
    look = undefined;
    keeper.follow();
  };
  if (mayHavePrivateStore()) {
    keeper.status('looking');
    void findPrivateStore().then((store) => keeper.connect(store));
  }
}
