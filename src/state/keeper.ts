/**
 * Looks after the saves while the game runs: when to save, what to do when another tab
 * or device saved the same company, and everything the player can do with slots and
 * copies. The shelf does the storing.
 */
import type { StoreApi } from 'zustand';
import type { StopId } from '../business/types';
import type { PrivateStore } from './privateStore';
import { compare, type Head, includes } from './record';
import { defaultSettings, gameOf } from './save';
import { BEFORE_ORDER, NAMED_COPIES, type Shelf, SLOTS } from './shelf';
import { type Host, Sync, type Theirs } from './sync';
import type {
  Clash,
  Cloud,
  Game,
  GameState,
  Keep,
  SaveData,
  Screen,
  Settings,
  Side,
} from './types';

/** Screens that ask about the phone on the bench, so they need one. */
const STOPS: StopId[] = ['prototype', 'lab', 'sample', 'price', 'plan'];

/** Long enough to gather up a burst of changes. */
const PAUSE = 600;

interface Question {
  theirs: Theirs & { game: Game };
  where: Clash['where'];
}

const when = (at: number) =>
  `${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })} at ` +
  new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const side = (game: Game): Side => ({
  company: game.company.name,
  phones: game.designs.length,
  at: game.lastSeen,
  did: game.diary[0]?.text,
});
const NOTHING = {
  company: null,
  designs: [],
  diary: [],
  business: undefined,
  running: false,
  past: [],
  future: [],
};

export class Keeper implements Host {
  private store!: StoreApi<GameState>;
  /** The save that what is on screen grew out of. */
  private held: Head | null = null;
  private dirty = false;
  private settingsDirty = false;
  /** False after a save that nothing would take. */
  private kept = true;
  /** Set while we change the game ourselves, which is no reason to save it. */
  private quiet = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Slots that were changed in two places and wait for an answer. */
  private questions = new Map<number, Question>();
  /** The automatic copy that holds our side while another tab's save is in the slot. */
  private aside: string | null = null;
  /** The player asked for a new company, so do not open an old one when it turns up. */
  private founding = false;
  private sync: Sync | null = null;

  constructor(private shelf: Shelf) {}

  /** What the game starts with. */
  begin() {
    const old = this.shelf.bringOldSave();
    const slot = this.shelf.bestSlot();
    let news: GameState['saveNews'] = null;
    if (old.state === 'damaged')
      news = {
        tone: 'warning',
        text: 'The game saved here earlier is damaged and cannot be read.',
      };
    const start = {
      ...NOTHING,
      slot: 0,
      previousVisit: 0,
      stack: [{ name: 'welcome' }] as Screen[],
      settings: this.shelf.settings()?.settings ?? defaultSettings,
      saveNews: news,
      ...(old.state === 'noRoom' && this.look(0, old.game)),
      ...(slot > 0 && this.open(slot)),
    };
    const slots = SLOTS.map((n) => this.shelf.info(n));
    const broken = slots.filter((s) => s.damaged).map((s) => s.slot);
    if (broken.length && !start.saveNews)
      start.saveNews = {
        tone: 'warning',
        text: `The company in slot ${broken.join(' and ')} is damaged, and no copy of it can be read.`,
      };
    return { ...start, slots };
  }

  /** Starts saving by itself. */
  attach(store: StoreApi<GameState>) {
    this.store = store;
    // An old save that did not fit yet is tried again.
    this.dirty = !!this.state.company && !this.state.slot;
    store.subscribe((s, p) => {
      if (this.quiet) return;
      const game =
        s.company !== p.company ||
        s.designs !== p.designs ||
        s.diary !== p.diary ||
        s.business !== p.business;
      this.dirty ||= game;
      this.settingsDirty ||= s.settings !== p.settings;
      if (game || s.settings !== p.settings) this.timer ??= setTimeout(() => this.saveNow(), PAUSE);
    });
  }

  /** Call once it is known whether the page has a private store. */
  connect(store: PrivateStore | null) {
    if (!store) return this.status('off');
    this.sync = new Sync(this.shelf, store, this);
    void this.sync.all();
  }

  /** The page is being put away, perhaps for good. */
  hide() {
    this.saveNow();
    void this.sync?.now();
  }
  /** The page is looked at again. */
  show() {
    this.follow();
    void this.sync?.all();
  }

  private get state() {
    return this.store.getState();
  }
  /** What is on screen, as it would be saved now. */
  private get game() {
    return gameOf(this.state, Date.now());
  }
  /**
   * A day has gone by. It is kept together with the next thing that happens, or when the page is
   * put away: days are quicker than saves, and writing down every one would cost a phone its breath.
   */
  drift(change: Partial<GameState>) {
    this.set(change);
    this.dirty = true;
  }
  private set(change: Partial<GameState>) {
    this.quiet = true;
    this.store.setState(change);
    this.quiet = false;
  }

  // Saving

  saveNow(): boolean {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.settingsDirty && this.shelf.putSettings(this.state.settings)) {
      this.settingsDirty = false;
      this.sync?.soon();
    }
    const saved = this.saveGame();
    this.report();
    return saved;
  }

  private saveGame(): boolean {
    const { game } = this;
    if (this.waitsForTab() && !this.dirty) return false;
    if (!game || !this.dirty) return this.kept;
    const slot = this.state.slot || this.shelf.freeSlot();
    if (!slot) {
      // Another tab or device took the last one since this company was started.
      if (this.kept)
        this.tell(
          `All five slots are taken, so ${game.company.name} is not being saved. ` +
            'Remove another company, or take a save code of this one.',
        );
      this.kept = false;
      return false;
    }
    const newest = this.shelf.latest(slot);
    const held = this.held;
    const other = this.isBehind(slot) && this.otherTab(slot);
    if (other) {
      this.setAside(slot, game);
      this.ask(slot, other);
      return false;
    }
    const parents = [held, newest.head].filter((h) => h !== null);
    const head = this.shelf.write(slot, game, parents, held?.cleared);
    this.kept = !!head;
    if (!head) return false;
    this.held = head;
    this.dirty = false;
    if (this.waitsForTab(slot)) {
      // What the other tab saved has gone, and so has the question.
      this.questions.delete(slot);
      if (this.aside) this.shelf.dropCopy(slot, this.aside);
      this.aside = null;
      this.set({ clash: null });
    }
    if (this.state.slot !== slot) {
      this.shelf.setLastOpen(slot);
      this.set({ slot });
    }
    this.founding = false;
    const { company, phones, at } = { ...side(game), company: game.company };
    this.set({
      slots: this.state.slots.map((s) =>
        s.slot === slot ? { ...s, company, phones, lastPlayed: at, damaged: false } : s,
      ),
    });
    if (this.shelf.thinned) {
      this.shelf.thinned = false;
      this.refresh();
      this.tell('This browser is nearly full, so the oldest automatic copies made way.', 'note');
    }
    this.sync?.soon(slot);
    return true;
  }

  /** For the private store: whether the shelf holds exactly what is on screen. */
  ready(): boolean {
    if (this.isBehind(this.state.slot)) this.follow();
    return this.saveNow();
  }

  /** Works out whether anything keeps the game once the page is closed. */
  private report() {
    const { cloud, company, saveFailed } = this.state;
    const elsewhere = cloud === 'on' || cloud === 'looking';
    const failed = !!company && !(this.kept && (this.shelf.drawer.lasting || elsewhere));
    if (failed !== saveFailed) this.set({ saveFailed: failed });
  }

  private tell(text: string, tone: 'note' | 'warning' = 'warning') {
    // A warning nobody has read yet matters more than a note.
    if (tone === 'note' && this.state.saveNews?.tone === 'warning') return;
    this.set({ saveNews: { tone, text } });
  }
  private noRoom() {
    this.tell(
      'There is no room for that in this browser. Delete a copy or a company you no longer need.',
    );
  }
  private refresh() {
    const slots = SLOTS.map((slot) => ({
      ...this.shelf.info(slot),
      twoVersions: this.questions.has(slot),
    }));
    this.set({ slots });
  }

  // Opening

  private look(slot: number, game: Game, stack: Screen[] = [{ name: 'home' }]) {
    const { company, designs, diary, business, lastSeen } = game;
    const known = (s: Screen) =>
      'id' in s
        ? designs.some((d) => d.id === s.id)
        : !STOPS.some((stop) => stop === s.name) || !!business?.project;
    const left = stack.filter((s) => s.name !== 'welcome' && known(s));
    return {
      company,
      designs,
      diary,
      business,
      // Nobody is looking yet, so no day passes.
      running: false,
      slot,
      previousVisit: lastSeen,
      past: [],
      future: [],
      stack: left.length ? left : [{ name: 'home' } as Screen],
    };
  }

  /**
   * Everything a slot needs to be played. Null when there is nothing in it to play.
   * With a `stack` the player stays where they are, so it is not the start of a visit.
   */
  private open(slot: number, stack?: Screen[]) {
    const found = this.shelf.read(slot);
    if (!found?.game) return null;
    const { head, game, rescued } = found;
    this.held = head;
    this.aside = null;
    this.dirty = false;
    this.kept = true;
    this.founding = false;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.shelf.setLastOpen(slot);
    // Puts the rescued game where the damaged one was.
    if (rescued) this.shelf.put(slot, head, game);
    if (!stack) this.shelf.autoCopy(slot, 'Start of a visit', head, game);
    const what = rescued?.from === 'copy' ? 'a copy' : 'the save before it,';
    const text =
      rescued &&
      `The last save of ${game.company.name} was damaged. This is ${what} from ${when(rescued.at)}.`;
    return {
      ...this.look(slot, game, stack),
      ...(text && { saveNews: { tone: 'warning' as const, text } }),
    };
  }

  private enter(slot: number, stack?: Screen[]): boolean {
    const opened = this.open(slot, stack);
    if (!opened) return false;
    this.set({ ...opened, clash: null });
    this.refresh();
    this.raise();
    this.report();
    return true;
  }

  /** Opens the company played last, or the first screen when there is none. */
  private enterBest() {
    if (this.enter(this.shelf.bestSlot())) return;
    this.held = null;
    this.aside = null;
    this.dirty = false;
    this.kept = true;
    this.set({ ...NOTHING, slot: 0, previousVisit: 0, clash: null, stack: [{ name: 'welcome' }] });
    this.refresh();
    this.report();
  }

  /** Leaving a company is only safe once everything is stored. When it is not, this says why. */
  private leave(): boolean {
    if (this.saveNow()) return true;
    if (this.waitsForTab()) this.raise();
    else
      this.tell(
        `${this.state.company?.name} cannot be stored right now. ` +
          'Take a save code of it before you close the game.',
      );
    return false;
  }

  openSlot(slot: number): boolean {
    if (slot === this.state.slot) {
      this.raise();
      return true;
    }
    if (!this.leave()) return false;
    if (this.enter(slot)) return true;
    this.tell(`The company in slot ${slot} is damaged, and no copy of it can be read.`);
    return false;
  }

  newSlot(): boolean {
    if (!this.shelf.freeSlot() || !this.leave()) return false;
    this.held = null;
    this.founding = true;
    this.set({ ...NOTHING, slot: 0, previousVisit: 0, clash: null, stack: [{ name: 'welcome' }] });
    this.refresh();
    return true;
  }

  /** Writes a game into a free slot. */
  private settleIn(game: Game): { slot: number; head: Head } | null {
    const slot = this.shelf.freeSlot();
    if (!slot) return null;
    const before = this.shelf.latest(slot).head;
    const head = this.shelf.write(slot, game, before ? [before] : []);
    if (!head) {
      this.noRoom();
      return null;
    }
    this.sync?.soon(slot);
    return { slot, head };
  }

  copySlot(slot: number): number | null {
    if (slot === this.state.slot && !this.leave()) return null;
    const game = this.shelf.read(slot)?.game;
    const copy = game && this.settleIn(game);
    this.refresh();
    return copy ? copy.slot : null;
  }

  saveOf(slot = this.state.slot): SaveData | null {
    const game = slot === this.state.slot ? this.game : this.shelf.read(slot)?.game;
    return game ? { version: 1, ...game, settings: this.state.settings } : null;
  }

  addGame(save: SaveData): number | null {
    const game = gameOf(save);
    if (!game || !this.leave()) return null;
    // On a new device the settings come along. Elsewhere the player has their own.
    const first = this.state.slots.every((s) => !s.company);
    const added = this.settleIn(game);
    if (!added) return null;
    if (first) this.store.setState({ settings: save.settings });
    this.enter(added.slot);
    return added.slot;
  }

  removeSlot(slot: number) {
    const open = slot === this.state.slot;
    this.questions.delete(slot);
    this.shelf.clear(slot);
    this.sync?.soon(slot);
    if (open) this.enterBest();
    else this.refresh();
    // A company that found no slot may have one now.
    if (!this.state.slot) this.saveNow();
  }

  // Copies

  keepCopy(name: string, replaces?: string): boolean {
    const { slot } = this.state;
    const named = this.shelf.copies(slot).filter((c) => c.kind === 'named');
    if (named.length >= NAMED_COPIES && !named.some((c) => c.id === replaces)) return false;
    const now = this.savedNow();
    if (!now) {
      this.leave();
      return false;
    }
    if (!this.shelf.addCopy(slot, { kind: 'named', name, of: now.head }, now.game)) {
      this.noRoom();
      return false;
    }
    if (replaces) this.removeCopy(slot, replaces);
    else this.copiesChanged(slot);
    return true;
  }

  keepAuto(why: string, must = false) {
    const { slot } = this.state;
    const now = this.savedNow();
    if (!now) return;
    const { head, game } = now;
    const made = must
      ? this.shelf.addCopy(slot, { kind: 'auto', name: why, of: head }, game) !== null
      : this.shelf.autoCopy(slot, why, head, game);
    if (made) this.copiesChanged(slot);
  }

  /**
   * Keeps the way back from a stock order: the game as it stands. False, with the reason told, when there
   * can be none. Then nothing may be ordered.
   */
  secureWayBack(order: string): boolean {
    const now = this.savedNow();
    if (!now) {
      // Where nothing can be saved at all the player has long been told, and may play on all the same.
      if (this.state.saveFailed) return true;
      this.leave();
      return false;
    }
    const { slot } = this.state;
    if (!this.shelf.secure(slot, `${BEFORE_ORDER} ${order}`, now.head, now.game)) {
      this.tell(
        'Nothing was ordered. This browser has no room for a copy from before the order, and without one ' +
          'there would be no way back. Delete a copy or a company you no longer need, and order again.',
      );
      return false;
    }
    this.copiesChanged(slot);
    return true;
  }

  /** What is on screen, once that is what the slot holds. A copy is always a copy of a save. */
  private savedNow(): { head: Head; game: Game } | null {
    const { slot } = this.state;
    if (!slot) return null;
    // Another tab may have saved something else, or removed the company.
    this.dirty ||= this.isBehind(slot);
    const { game } = this;
    if (!this.saveNow() || !game || !this.held) return null;
    return { head: this.held, game };
  }

  removeCopy(slot: number, id: string) {
    const copy = this.shelf.copies(slot).find((c) => c.id === id);
    if (!copy) return;
    this.shelf.dropCopy(slot, id);
    const found = copy.kind === 'named' && this.shelf.read(slot);
    if (found) {
      // Written down with the slot, so another device deletes it as well.
      const parent = { ...found.head, dropped: [...found.head.dropped, id] };
      const head = this.shelf.write(slot, found.game, [parent]);
      if (head && slot === this.state.slot && this.held && includes(this.held, found.head))
        this.held = head;
    }
    this.copiesChanged(slot);
  }

  restoreCopy(slot: number, id: string): boolean {
    if (!this.leave()) return false;
    const found = this.shelf.read(slot);
    const game = this.shelf.openCopy(slot, id);
    if (!found || !game) {
      this.tell('That copy is damaged and cannot be opened. The others are not affected.');
      return false;
    }
    const safe =
      !found.game || this.shelf.autoCopy(slot, 'Before going back', found.head, found.game, true);
    if (!safe || !this.shelf.write(slot, game, [found.head])) {
      this.noRoom();
      return false;
    }
    this.sync?.soon(slot);
    return this.enter(slot, [{ name: 'home' }]);
  }

  private copiesChanged(slot: number) {
    this.refresh();
    this.sync?.soon(slot);
  }

  // Other tabs and devices

  /** The shelf may have changed under us: another tab saved, or another device did. */
  follow(from: Clash['where'] = 'tab') {
    this.dropAnswered();
    this.followMove();
    const { slot, company, stack } = this.state;
    if (!slot) {
      if (!company && !this.founding && this.shelf.bestSlot()) return this.enterBest();
      return this.refresh();
    }
    const waiting = this.waitsForTab();
    if (!this.isBehind(slot)) {
      // Damaged or wiped while we were playing, but the whole game is still here.
      const { head } = this.shelf.latest(slot);
      this.dirty ||= waiting || !head || !includes(head, this.held!);
      this.saveNow();
      return this.refresh();
    }
    if (waiting) {
      // The other tab went on saving, or removed the company.
      const other = this.otherTab(slot);
      if (other) return this.ask(slot, other);
      this.dirty = true;
    }
    if (this.dirty) return void this.saveNow();
    if (!this.enter(slot, stack)) {
      this.enterBest();
      return this.tell(
        `${company?.name} was removed ${from === 'tab' ? 'in another tab' : 'on another device'}.`,
      );
    }
    if (from === 'device')
      this.tell(`This is ${this.state.company?.name} as you left it on your other device.`, 'note');
    return undefined;
  }

  /** Whether another tab has saved this slot since we last looked. */
  private isBehind(slot: number): boolean {
    const newest = this.shelf.latest(slot).head;
    return !!newest && !!this.held && !includes(this.held, newest);
  }

  /** Whether the player still has to choose between this tab and another. */
  private waitsForTab(slot = this.state.slot): boolean {
    return this.questions.get(slot)?.where === 'tab';
  }

  /** Another tab gave our company a different slot, to make room for one from elsewhere. */
  private followMove() {
    const { slot } = this.state;
    const newest = this.shelf.latest(slot).head;
    const { held } = this;
    if (!newest || !held || compare(held, newest) !== 'strangers') return;
    const to = SLOTS.find((n) => {
      const { head } = this.shelf.latest(n);
      return n !== slot && head && includes(head, held);
    });
    if (!to) return;
    const question = this.questions.get(slot);
    this.questions.delete(slot);
    if (question) this.questions.set(to, question);
    this.shelf.setLastOpen(to);
    this.set({ slot: to });
  }

  /** Questions that another tab answered meanwhile. */
  private dropAnswered() {
    for (const [slot, { where, theirs }] of this.questions) {
      const { head } = this.shelf.latest(slot);
      if (where !== 'device' || !head || !includes(head, theirs.head)) continue;
      this.questions.delete(slot);
      if (this.state.clash?.slot === slot) this.set({ clash: null });
    }
  }

  clash(slot: number, { head, game }: Theirs) {
    const now = this.questions.get(slot);
    const { rev, visit } = now?.theirs.head ?? {};
    // Asked before. After "later" it waits until the slot is opened again.
    if (!game || now?.where === 'tab' || (rev === head.rev && visit === head.visit)) return;
    this.ask(slot, { theirs: { head, game }, where: 'device' });
  }

  moved(from: number, to: number) {
    const { slot, company } = this.state;
    if (slot !== from) return;
    this.held = this.shelf.latest(to).head;
    this.shelf.setLastOpen(to);
    this.set({ slot: to });
    this.tell(
      `Another device already has a company in slot ${from}, so ${company?.name} is now in slot ${to}.`,
      'note',
    );
  }

  useSettings(settings: Settings) {
    this.set({ settings });
  }

  status(cloud: Cloud) {
    if (cloud !== this.state.cloud) this.set({ cloud });
    this.report();
  }

  private ask(slot: number, question: Question) {
    this.questions.set(slot, question);
    this.refresh();
    this.raise();
  }

  /** What another tab has put in this slot. */
  private otherTab(slot: number): Question | null {
    const found = this.shelf.read(slot);
    return found?.game ? { theirs: { head: found.head, game: found.game }, where: 'tab' } : null;
  }

  /** Puts the question about the open slot to the player, if there is one. */
  private raise() {
    const { slot } = this.state;
    const question = this.questions.get(slot);
    const mine = this.dirty || this.aside ? this.game : gameOf(this.state, this.held?.at);
    if (!question || !mine) return;
    const { where, theirs } = question;
    const roomForBoth = this.shelf.freeSlot() !== null;
    this.set({ clash: { slot, where, mine: side(mine), theirs: side(theirs.game), roomForBoth } });
  }

  /** Our side of a question about two tabs, stored so that closing the page loses nothing. */
  private setAside(slot: number, game: Game) {
    if (this.aside) this.shelf.dropCopy(slot, this.aside);
    const copy = { kind: 'auto' as const, name: 'Changes from another tab', of: this.held! };
    this.aside = this.shelf.addCopy(slot, copy, game);
    this.kept = this.aside !== null;
    this.dirty = this.aside === null;
  }

  settleClash(keep: Keep): boolean {
    const { slot } = this.state;
    const asked = this.questions.get(slot);
    if (keep === 'later' || !asked) {
      this.set({ clash: null });
      return true;
    }
    // The last changes count too. With another tab in the way they are only set aside.
    const saved = this.saveNow();
    if (asked.where === 'device' && this.isBehind(slot)) {
      // Another tab got in between. See what is there now, and ask again if need be.
      this.follow();
      return false;
    }
    const question = (asked.where === 'tab' && this.otherTab(slot)) || asked;
    const settled = (saved || asked.where === 'tab') && this.settle(slot, question, keep);
    if (!settled) {
      this.noRoom();
      return false;
    }
    this.questions.delete(slot);
    this.aside = null;
    this.held = settled.head;
    this.dirty = false;
    this.kept = true;
    this.shelf.setLastOpen(settled.slot);
    if (keep === 'theirs') this.set(this.look(slot, question.theirs.game, this.state.stack));
    this.set({ slot: settled.slot, clash: null });
    this.refresh();
    this.report();
    this.sync?.soon(slot);
    this.sync?.soon(settled.slot);
    return true;
  }

  /** Nothing is written over before a copy of it is safe. Null when there is no room for that. */
  private settle(slot: number, { theirs }: Question, keep: 'mine' | 'theirs' | 'both') {
    const mine = this.game!;
    const held = this.held!;
    const both = [held, theirs.head];
    const notChosen = 'The version you did not choose';
    if (keep === 'theirs') {
      const safe = this.aside || this.shelf.autoCopy(slot, notChosen, held, mine, true);
      const head = safe ? this.shelf.write(slot, theirs.game, both) : null;
      return head && { slot, head };
    }
    if (keep === 'both') {
      const own = this.settleIn(mine);
      if (!own || !this.shelf.write(slot, theirs.game, both)) return null;
      if (this.aside) this.shelf.dropCopy(slot, this.aside);
      return own;
    }
    // Ours is about to be saved, so theirs can have the place of the copy.
    const wasAside = this.aside !== null;
    if (this.aside) this.shelf.dropCopy(slot, this.aside);
    this.aside = null;
    const safe = this.shelf.autoCopy(slot, notChosen, theirs.head, theirs.game, true);
    const head = safe ? this.shelf.write(slot, mine, both) : null;
    if (!head && wasAside) this.setAside(slot, mine);
    return head && { slot, head };
  }
}
