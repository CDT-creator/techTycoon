/**
 * Keeps the slots in this browser and those in the player's private store alike.
 * Each slot is compared by its history. If only one side changed, that one is copied
 * over. If both did, the player is asked and nothing is touched until then.
 */
import { pack, unpack } from './pack';
import { type Doc, DOC_LIMIT, type PrivateStore, StoreError } from './privateStore';
import {
  compare,
  type CopyHead,
  type Head,
  parse,
  readCopyHead,
  readHead,
  seal,
  unseal,
} from './record';
import { cleanSettings, isObject, repairGame } from './save';
import { AUTO_COPIES, type Shelf, SLOTS } from './shelf';
import type { Cloud, Game, Settings } from './types';

export interface Theirs {
  head: Head;
  game: Game | null;
}
/** What the game does with the news. */
export interface Host {
  /** Makes sure that the shelf holds what is on screen. False when it cannot. */
  ready(): boolean;
  /** Something on the shelf changed. */
  follow(from: 'device'): void;
  moved(from: number, to: number): void;
  clash(slot: number, theirs: Theirs): void;
  useSettings(settings: Settings): void;
  status(cloud: Cloud): void;
}

/** The form the documents are written in. One from a newer game is left alone. */
const FORM = 1;
const slotDoc = (slot: number) => `slot-${slot}`;
const copiesDoc = (slot: number) => `slot-${slot}-copies`;

/**
 * What to do about a slot. `took` and `merged` have changed it here already; `send` and
 * `merged` still have to reach the store. The last two need the player or a free slot.
 */
type Verdict = 'fine' | 'send' | 'took' | 'merged' | 'both' | 'strangers';

const FIRST_WAIT = 15_000;
const LONGEST_WAIT = 300_000;

export class Sync {
  private work = Promise.resolve();
  private stopped = false;
  private failures = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private changed = new Set<number>();
  /** The copies each slot had when they were last alike on both sides. */
  private copiesSent = new Map<number, string>();
  /** When the settings were changed that the store has. */
  private settingsSent: number | undefined;

  constructor(
    private shelf: Shelf,
    private store: PrivateStore,
    private host: Host,
  ) {}

  /** Compares everything: at the start, and when the player comes back to the page. */
  all(): Promise<void> {
    return this.queue(() => this.compareAll());
  }

  /** Sends a slot in a few seconds, so a busy player does not mean a busy store. */
  soon(slot?: number) {
    if (slot) this.changed.add(slot);
    // Where the browser keeps nothing, this is the only save there is.
    this.timer ??= setTimeout(() => void this.now(), this.shelf.drawer.lasting ? 10_000 : 1500);
  }

  /** Sends what is waiting. */
  now(): Promise<void> {
    if (this.timer === undefined) return this.work;
    clearTimeout(this.timer);
    this.timer = undefined;
    const slots = [...this.changed];
    this.changed.clear();
    return this.queue(async () => {
      for (const slot of slots) await this.compareOne(slot);
      if (this.shelf.settings()?.at !== this.settingsSent)
        await this.sendSettings(await this.load('settings'));
    });
  }

  /** One job at a time, so no document is ever written twice at once. */
  private queue(job: () => Promise<void>): Promise<void> {
    this.work = this.work.then(async () => {
      if (this.stopped) return;
      clearTimeout(this.retry);
      try {
        await job();
        this.failures = 0;
        this.host.status('on');
      } catch (e) {
        if (!(e instanceof StoreError)) console.error(e);
        this.stopped = e instanceof StoreError && e.lasting;
        this.host.status(this.stopped ? 'off' : 'trouble');
        if (this.stopped) return;
        const wait = Math.min(LONGEST_WAIT, FIRST_WAIT * 2 ** this.failures++);
        this.retry = setTimeout(() => void this.all(), wait);
      }
    });
    return this.work;
  }

  private async compareAll() {
    const docs = await this.store.list();
    if (!docs) throw new StoreError('Not certain yet', false);
    const theirs = new Map<number, Theirs | 'newer' | null>();
    for (const slot of SLOTS) theirs.set(slot, await openRecord(docs.get(slotDoc(slot))));

    // From here to `follow` nothing waits, so the player cannot change anything in between.
    const ready = this.host.ready();
    const send: number[] = [];
    const strangers: [slot: number, theirs: Theirs][] = [];
    for (const [slot, other] of theirs) {
      if (other === 'newer') continue;
      const verdict = this.weigh(slot, other);
      if (verdict === 'send' || verdict === 'merged') send.push(slot);
      if (verdict === 'strangers') strangers.push([slot, other!]);
      if (verdict === 'both') this.host.clash(slot, other!);
    }
    for (const [slot, other] of strangers) {
      const to = this.shelf.freeSlot();
      const room = to && theirs.get(to) !== 'newer' && ready && this.shelf.move(slot, to);
      if (!to || !room) {
        this.host.clash(slot, other);
        continue;
      }
      this.host.moved(slot, to);
      this.shelf.put(slot, other.head, other.game);
      send.push(to);
    }
    this.takeSettings(docs.get('settings'));
    this.host.follow('device');

    for (const slot of send) await this.send(slot);
    for (const slot of SLOTS)
      if (theirs.get(slot) !== 'newer') await this.compareCopies(slot, docs.get(copiesDoc(slot)));
    await this.sendSettings(docs.get('settings'));
  }

  private async compareOne(slot: number) {
    const theirs = await openRecord(await this.load(slotDoc(slot)));
    if (theirs === 'newer' || !this.host.ready()) return;
    const verdict = this.weigh(slot, theirs);
    // Making room for a stranger needs a look at the other slots.
    if (verdict === 'strangers') return this.compareAll();
    if (verdict === 'both') this.host.clash(slot, theirs!);
    if (verdict === 'took' || verdict === 'merged') this.host.follow('device');
    if (verdict === 'send' || verdict === 'merged') await this.send(slot);
    if (this.copyList(slot) !== this.copiesSent.get(slot))
      await this.compareCopies(slot, await this.load(copiesDoc(slot)));
  }

  private async load(id: string): Promise<Doc | undefined> {
    const doc = await this.store.load(id);
    if (doc === null) throw new StoreError('Not certain yet', false);
    return doc;
  }

  /** Decides about one slot, and takes theirs over where that loses nothing. */
  private weigh(slot: number, theirs: Theirs | null): Verdict {
    const ours = this.shelf.read(slot);
    if (!theirs) return ours ? 'send' : 'fine';
    const take = () => (this.shelf.put(slot, theirs.head, theirs.game) ? 'took' : 'fine');
    if (!ours) return take();
    const verdict = compare(ours.head, theirs.head);
    if (verdict === 'same') return 'fine';
    if (verdict === 'ours') return 'send';
    if (verdict === 'theirs') return take();
    if (ours.game && theirs.game) return verdict;
    // Removed on one side and still played on the other: the company stays.
    const left = ours.game ? ours : theirs;
    const parents = [ours.head, theirs.head];
    return this.shelf.write(slot, left.game, parents, left.head.cleared) ? 'merged' : 'fine';
  }

  private async send(slot: number) {
    const ours = this.shelf.read(slot);
    if (!ours) return;
    const packed = await pack(seal(ours.head, ours.game));
    if (packed.length > DOC_LIMIT) throw new StoreError('Too big', false);
    await this.store.save(slotDoc(slot), { form: FORM, at: ours.head.at, record: packed });
  }

  private copyList = (slot: number) =>
    this.shelf
      .copies(slot)
      .map((c) => c.id)
      .sort()
      .join();

  /**
   * Both sides end up with all named copies and the newest automatic ones, except
   * those the player deleted.
   */
  private async compareCopies(slot: number, doc: Doc | undefined) {
    if (doc && doc.form !== FORM) return;
    const kept = isObject(doc?.copies) ? doc.copies : {};
    const here = () => this.shelf.copies(slot).filter((c) => !c.damaged);
    const known = new Set(here().map((c) => c.id));
    const arrived = new Map<string, { head: CopyHead; game: Game }>();
    for (const [id, packed] of Object.entries(kept)) {
      const copy = known.has(id) ? null : await openCopy(packed);
      if (copy) arrived.set(id, copy);
    }
    // Without a readable record on either side, the copies are what is left of the company.
    const { cleared = 0, dropped = [] } = this.shelf.latest(slot).head ?? {};
    const all: CopyHead[] = [...here(), ...[...arrived.values()].map((c) => c.head)]
      .filter((c) => c.order > cleared && !dropped.includes(c.id))
      .sort((a, b) => b.order - a.order || b.at - a.at);
    const autos = all.filter((c) => c.kind === 'auto').slice(0, AUTO_COPIES);
    const wanted = [...all.filter((c) => c.kind === 'named'), ...autos];
    const ids = new Set(wanted.map((c) => c.id));
    for (const id of known) if (!ids.has(id)) this.shelf.dropCopy(slot, id);
    for (const [id, copy] of arrived)
      if (ids.has(id)) this.shelf.putCopy(slot, copy.head, copy.game);
    if (arrived.size || known.size > ids.size) this.host.follow('device');

    const same = ids.size === Object.keys(kept).length && [...ids].every((id) => id in kept);
    if (!same) {
      const copies: Record<string, string> = {};
      let size = 0;
      for (const c of wanted) {
        const packed = await this.packCopy(slot, c, kept[c.id]);
        if (!packed || size + packed.length > DOC_LIMIT) continue;
        size += packed.length;
        copies[c.id] = packed;
      }
      await this.store.save(copiesDoc(slot), { form: FORM, copies });
    }
    this.copiesSent.set(slot, this.copyList(slot));
  }

  private async packCopy(slot: number, copy: CopyHead, kept: unknown): Promise<string | null> {
    if (typeof kept === 'string') return kept;
    const game = this.shelf.openCopy(slot, copy.id);
    return game && pack(seal(copy, game));
  }

  /** Each device keeps its own settings. One without any starts with those of the last. */
  private takeSettings(doc: Doc | undefined) {
    if (this.shelf.settings() || doc?.form !== FORM) return;
    const settings = cleanSettings(doc.settings);
    this.shelf.putSettings(settings, Number(doc.at) || 0);
    this.host.useSettings(settings);
  }
  private async sendSettings(doc: Doc | undefined) {
    const ours = this.shelf.settings();
    if (!ours || (doc && doc.form !== FORM)) return;
    if (ours.at > (Number(doc?.at) || 0))
      await this.store.save('settings', { form: FORM, at: ours.at, settings: ours.settings });
    this.settingsSent = ours.at;
  }
}

/** Null when there is nothing, or nothing that can be read. */
async function openRecord(doc: Doc | undefined): Promise<Theirs | 'newer' | null> {
  if (!doc) return null;
  if (doc.form !== FORM) return 'newer';
  const opened = await openPacked(doc.record);
  const head = opened && readHead(opened.head);
  return head && { head, game: repairGame(parse(opened.body)) };
}

async function openCopy(packed: unknown): Promise<{ head: CopyHead; game: Game } | null> {
  const opened = await openPacked(packed);
  const head = opened && readCopyHead(opened.head);
  const game = opened && repairGame(parse(opened.body));
  return head && game && { head, game };
}

async function openPacked(packed: unknown) {
  if (typeof packed !== 'string') return null;
  try {
    return unseal(await unpack(packed));
  } catch {
    return null;
  }
}
