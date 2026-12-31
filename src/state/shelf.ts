/**
 * The five slots in the browser's storage. Everything here happens at once, so it can
 * also run while the page is being closed.
 *
 * A slot has two records, a and b. A save always goes over the older one and is read
 * back before it counts, so at any moment there is a whole game to fall back on. Its
 * copies are kept beside it, each under a name of its own.
 */
import type { Drawer } from './drawer';
import {
  allDropped,
  type CopyHead,
  follow,
  type Head,
  parse,
  readCopyHead,
  readHead,
  revOfDamaged,
  seal,
  unseal,
} from './record';
import { cleanSettings, gameOf, parseSave, repairGame, written } from './save';
import type { CopyInfo, Game, Settings, SlotInfo } from './types';

export const SLOTS = [1, 2, 3, 4, 5] as const;
export const AUTO_COPIES = 3;
export const NAMED_COPIES = 3;
/** Automatic copies are at least this far apart, or three quick ones would push out the rest. */
const GAP = 5 * 60_000;

/** The one save of the first version. It is read once and never written again. */
export const OLD_SAVE = 'tech-tycoon/save';
export const ROOT = 'tech-tycoon/2/';
const SETTINGS = `${ROOT}settings`;
const LAST_OPEN = `${ROOT}open`;
const SIDES = ['a', 'b'] as const;
const recordKey = (slot: number, side: (typeof SIDES)[number]) => `${ROOT}slot${slot}/${side}`;
const copyKey = (slot: number, id: string) => `${ROOT}slot${slot}/copy/${id}`;

/** How the copy made before a stock order is called. When money runs out, it is the way back. */
export const BEFORE_ORDER = 'Before ordering';

/**
 * The automatic copies that stay, out of all there are, newest first. The latest one from before an
 * order is among them, however many came after it: without it a bad order could not be taken back.
 */
export function lastingCopies<T extends Pick<CopyInfo, 'name'>>(autos: T[]): T[] {
  const newest = autos.slice(0, AUTO_COPIES);
  const order = autos.find((c) => c.name.startsWith(BEFORE_ORDER));
  return !order || newest.includes(order) ? newest : [...newest.slice(0, AUTO_COPIES - 1), order];
}

/** Letters by which the two records of a slot may grow with one more order and its line in the diary. */
const ORDER_ROOM = 2000;

/** A short word nobody else will think of. */
export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, '0');

export type ShelfCopy = CopyHead & Pick<CopyInfo, 'damaged'>;

export interface Found {
  head: Head;
  /** Null once the company has been removed. */
  game: Game | null;
  /** Set when the last save was damaged and this is what could be saved of it. */
  rescued: { from: 'record' | 'copy'; at: number } | null;
}

export class Shelf {
  /** Automatic copies had to go to make room for a save. */
  thinned = false;

  constructor(
    readonly drawer: Drawer,
    readonly visit = newId(),
  ) {}

  /** The newest record that can be trusted, as text, and which of the two to write over next. */
  latest(slot: number) {
    const sides = SIDES.map((side) => {
      const text = this.drawer.get(recordKey(slot, side));
      const opened = unseal(text);
      return { side, text, head: opened && readHead(opened.head), body: opened?.body ?? 'null' };
    });
    const [a, b] = sides as [(typeof sides)[0], (typeof sides)[0]];
    const newest = (b.head?.rev ?? -1) > (a.head?.rev ?? -1) ? b : a;
    const other = newest === a ? b : a;
    // Damage to the older of the two costs nothing, so it is only mentioned when it might be newer.
    const lost = sides.some(
      (s) => s.text && !s.head && (revOfDamaged(s.text) ?? Infinity) > (newest.head?.rev ?? -1),
    );
    return {
      head: newest.head,
      body: newest.body,
      spare: newest.head ? other.side : newest.side,
      lost,
    };
  }

  /** The game in a slot. When its last save is damaged, the newest good one takes its place. */
  read(slot: number): Found | null {
    const { head, body, lost } = this.latest(slot);
    const game = repairGame(parse(body));
    if (head && !lost) return { head, game, rescued: null };
    const known = game ? head!.rev : -1;
    const newer = this.copies(slot)
      .filter((c) => !c.damaged && c.of.rev > known)
      .sort((x, y) => y.of.rev - x.of.rev);
    for (const copy of newer) {
      const kept = this.openCopy(slot, copy.id);
      if (kept) return { head: copy.of, game: kept, rescued: { from: 'copy', at: copy.at } };
    }
    return game && { head: head!, game, rescued: { from: 'record', at: head!.at } };
  }

  /** Whether a new company can go here. A slot with something unreadable in it is not free. */
  isFree(slot: number): boolean {
    const { head, body, lost } = this.latest(slot);
    if (lost) return false;
    return head ? body === 'null' : this.copies(slot).length === 0;
  }
  freeSlot(): number | null {
    return SLOTS.find((slot) => this.isFree(slot)) ?? null;
  }

  /**
   * Saves a game that takes the place of `parents`. Null when the storage would not
   * have it; then nothing has changed.
   */
  write(slot: number, game: Game | null, parents: Head[], cleared?: number): Head | null {
    const head: Head = {
      ...follow(this.visit, Date.now(), parents),
      cleared: cleared ?? Math.max(0, ...parents.map((p) => p.cleared)),
      dropped: allDropped(parents),
    };
    return this.put(slot, head, game) ? head : null;
  }

  /** Writes a record exactly as it is, history and all. */
  put(slot: number, head: Head, game: Game | null): boolean {
    const { spare, lost } = this.latest(slot);
    const kept = this.fit(slot, recordKey(slot, spare), seal(head, written(game)));
    // With a good record in place, a damaged one beside it is of no more use.
    if (kept && lost && this.latest(slot).lost)
      this.drawer.remove(recordKey(slot, spare === 'a' ? 'b' : 'a'));
    return kept;
  }

  private fit(slot: number, key: string, text: string): boolean {
    let result = this.place(key, text);
    if (result !== 'full') return result === 'kept';
    // The game being played matters more than old automatic copies. Named ones are never touched.
    const old = this.expendable(slot);
    const room = old.reduce((sum, c) => sum + c.size, this.drawer.get(key)?.length ?? 0);
    if (room < text.length) return false;
    for (const copy of old) {
      this.drawer.remove(copy.key);
      this.thinned = true;
      result = this.place(key, text);
      if (result !== 'full') break;
    }
    return result === 'kept';
  }

  /** Writes and reads back. Some browsers say yes and keep nothing. */
  private place(key: string, text: string): 'kept' | 'full' | 'refused' {
    const result = this.drawer.set(key, text);
    return result === 'kept' && this.drawer.get(key) !== text ? 'refused' : result;
  }

  /**
   * Automatic copies in the order they may go: this slot's first, oldest first. The way back from
   * the last order of a company goes only when nothing else is left.
   */
  private expendable(slot: number) {
    const autos = SLOTS.flatMap((s) => {
      const own = this.copies(s).filter((c) => c.kind === 'auto');
      const wayBack = own.find((c) => c.name.startsWith(BEFORE_ORDER));
      return own.map((c) => ({ ...c, slot: s, wayBack: c === wayBack }));
    });
    return autos
      .sort(
        (a, b) =>
          Number(a.wayBack) - Number(b.wayBack) ||
          Number(b.slot === slot) - Number(a.slot === slot) ||
          a.at - b.at,
      )
      .map((c) => {
        const key = copyKey(c.slot, c.id);
        return {
          key,
          size: this.drawer.get(key)?.length ?? 0,
          /** The way back of another company, which no order of this one may take. */
          theirs: c.wayBack && c.slot !== slot,
        };
      });
  }

  /** Newest first. */
  copies(slot: number): ShelfCopy[] {
    const prefix = copyKey(slot, '');
    return this.drawer
      .keys()
      .filter((key) => key.startsWith(prefix))
      .map((key) => this.copyAt(key, key.slice(prefix.length)))
      .sort((a, b) => b.order - a.order || b.at - a.at);
  }

  private copyAt(key: string, id: string): ShelfCopy {
    const text = this.drawer.get(key) ?? '';
    const opened = unseal(text);
    const good = opened && readCopyHead(opened.head);
    if (good) return { ...good, id };
    // What it was called can often still be read.
    const head = readCopyHead(parse(text.split('\n', 2)[1] ?? ''));
    const none = { rev: 0, visit: '', at: 0, seen: {}, cleared: 0, dropped: [] };
    const blank = { kind: 'auto' as const, name: '', at: 0, phones: 0, order: 0, of: none };
    return { ...(head ?? blank), id, damaged: true };
  }

  openCopy(slot: number, id: string): Game | null {
    const opened = unseal(this.drawer.get(copyKey(slot, id)));
    return opened && repairGame(parse(opened.body));
  }

  /** Returns its id, or null when there is no room. */
  addCopy(slot: number, copy: Pick<CopyHead, 'kind' | 'name' | 'of'>, game: Game): string | null {
    const others = this.copies(slot);
    const { cleared } = this.latest(slot).head ?? copy.of;
    const head: CopyHead = {
      id: newId(),
      ...copy,
      at: Date.now(),
      phones: game.designs.length,
      order: 1 + Math.max(cleared, copy.of.cleared, ...others.map((c) => c.order)),
    };
    const key = copyKey(slot, head.id);
    const text = seal(head, written(game));
    let result = this.place(key, text);
    const autos = others.filter((c) => c.kind === 'auto');
    if (result === 'full' && head.kind === 'auto' && autos.length >= AUTO_COPIES) {
      // One of them was about to make way in any case.
      const stays = lastingCopies([head, ...autos]);
      for (const c of autos) if (!stays.includes(c)) this.dropCopy(slot, c.id);
      result = this.place(key, text);
    }
    if (result !== 'kept') return null;
    this.trim(slot);
    return head.id;
  }

  /**
   * The copy from before a stock order. It counts only once it can be opened again and the save with the
   * order fits beside it. Older automatic copies make way for it. When even that is not enough, false,
   * and every copy is where it was.
   */
  secure(slot: number, name: string, of: Head, game: Game): boolean {
    // Where nothing is taken any more, making room would only lose what is there.
    if (this.probe(1) === 'refused') return false;
    const old = this.expendable(slot)
      .filter(({ theirs }) => !theirs)
      .map(({ key }) => ({ key, text: this.drawer.get(key)! }));
    for (const next of [...old, null]) {
      const id = this.addCopy(slot, { kind: 'auto', name, of }, game);
      if (id && this.openCopy(slot, id) && this.takesOneMore(slot)) return true;
      if (id) this.dropCopy(slot, id);
      if (next) this.drawer.remove(next.key);
    }
    for (const { key, text } of old) this.drawer.set(key, text);
    return false;
  }
  /** Whether the next save fits. It goes over the older of the two records. */
  private takesOneMore(slot: number): boolean {
    const [a, b] = SIDES.map((side) => this.drawer.get(recordKey(slot, side))?.length ?? 0);
    return this.probe(Math.abs(a! - b!) + ORDER_ROOM) === 'kept';
  }
  /** What the storage says to so many letters more. */
  private probe(letters: number) {
    const key = `${ROOT}room`;
    const answer = this.place(key, ' '.repeat(letters));
    this.drawer.remove(key);
    return answer;
  }

  /** Unless asked for, not when the last one is only minutes old. Never the same save twice. */
  autoCopy(slot: number, name: string, of: Head, game: Game, asked = false): boolean {
    const autos = this.copies(slot).filter((c) => c.kind === 'auto' && !c.damaged);
    if (autos.some((c) => c.of.rev === of.rev && c.of.visit === of.visit)) return true;
    const now = Date.now();
    if (!asked && autos.some((c) => Math.abs(now - c.at) < GAP)) return false;
    return this.addCopy(slot, { kind: 'auto', name, of }, game) !== null;
  }

  /** Puts back a copy exactly as it was on another device or in another slot. */
  putCopy(slot: number, head: CopyHead, game: Game): boolean {
    return this.place(copyKey(slot, head.id), seal(head, written(game))) === 'kept';
  }
  dropCopy(slot: number, id: string) {
    this.drawer.remove(copyKey(slot, id));
  }
  private trim(slot: number) {
    const autos = this.copies(slot).filter((c) => c.kind === 'auto');
    const stays = lastingCopies(autos);
    for (const c of autos) if (!stays.includes(c)) this.dropCopy(slot, c.id);
  }

  /** Removes a company and its copies, and leaves a note so other devices remove it too. */
  clear(slot: number) {
    const { head } = this.latest(slot);
    const copies = this.copies(slot);
    for (const c of copies) this.dropCopy(slot, c.id);
    const cleared = Math.max(head?.cleared ?? 0, ...copies.map((c) => c.order));
    const gone = this.write(
      slot,
      null,
      head ? [head] : copies.slice(0, 1).map((c) => c.of),
      cleared,
    );
    const { spare } = this.latest(slot);
    this.drawer.remove(recordKey(slot, spare));
    if (!gone) for (const side of SIDES) this.drawer.remove(recordKey(slot, side));
  }

  /** Moves a company and its copies to a free slot. Null when there is no room for that. */
  move(from: number, to: number): Head | null {
    const found = this.read(from);
    if (!found) return null;
    const target = this.latest(to).head;
    const head = this.write(to, found.game, target ? [found.head, target] : [found.head]);
    if (!head) return null;
    for (const copy of this.copies(from)) {
      const game = this.openCopy(from, copy.id);
      if (game) this.putCopy(to, { ...copy, order: copy.order + head.cleared }, game);
      this.dropCopy(from, copy.id);
    }
    for (const side of SIDES) this.drawer.remove(recordKey(from, side));
    return head;
  }

  info(slot: number): SlotInfo {
    const found = this.read(slot);
    const game = found?.game;
    return {
      slot,
      company: game?.company ?? null,
      phones: game?.designs.length ?? 0,
      lastPlayed: game?.lastSeen ?? 0,
      copies: this.listCopies(slot),
      damaged: !game && !this.isFree(slot),
      twoVersions: false,
    };
  }
  private listCopies(slot: number): CopyInfo[] {
    return this.copies(slot).map(({ order: _order, of: _of, ...copy }) => copy);
  }

  /** The slot to start in: the last one open, or else the one played last. 0 when all are empty. */
  bestSlot(): number {
    const last = Number(this.drawer.get(LAST_OPEN));
    const played = SLOTS.flatMap((slot) => {
      const game = this.read(slot)?.game;
      return game ? [{ slot, at: game.lastSeen }] : [];
    });
    if (played.some((p) => p.slot === last)) return last;
    return played.sort((a, b) => b.at - a.at)[0]?.slot ?? 0;
  }
  setLastOpen(slot: number) {
    // Other tabs hear of every write, so only when it is news.
    if (this.drawer.get(LAST_OPEN) !== `${slot}`) this.drawer.set(LAST_OPEN, `${slot}`);
  }

  settings(): { at: number; settings: Settings } | null {
    const opened = unseal(this.drawer.get(SETTINGS));
    const at = (opened?.head as { at?: unknown } | undefined)?.at;
    if (!opened || typeof at !== 'number') return null;
    return { at, settings: cleanSettings(parse(opened.body)) };
  }
  putSettings(settings: Settings, at = Date.now()): boolean {
    return this.place(SETTINGS, seal({ at }, settings)) === 'kept';
  }

  /**
   * Moves the one save of the first version into slot 1. The old text is left where it
   * is, as a last backup. Returns it when there is no room for a second one.
   */
  bringOldSave(): { state: 'none' | 'moved' | 'damaged' } | { state: 'noRoom'; game: Game } {
    const text = this.drawer.get(OLD_SAVE);
    const used = this.drawer.keys().some((key) => key.startsWith(`${ROOT}slot`));
    if (!text || used) return { state: 'none' };
    const old = parseSave(text);
    if (!old) return { state: 'damaged' };
    this.putSettings(old.settings, old.lastSeen);
    const game = gameOf(old);
    if (!game) return { state: 'none' };
    return this.write(1, game, []) ? { state: 'moved' } : { state: 'noRoom', game };
  }
}
