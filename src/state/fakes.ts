/** Stand-ins for tests: a storage that can be full or damaged, and a private store. */
import type { Drawer } from './drawer';
import { type Doc, type PrivateStore, StoreError } from './privateStore';

export class FakeDrawer implements Drawer {
  readonly kept = new Map<string, string>();
  /** Letters it can hold in all, names included. */
  limit = Infinity;
  /** 'refuses' says no. 'forgets' says yes and keeps something else. */
  mood: 'works' | 'refuses' | 'forgets' = 'works';

  constructor(readonly lasting = true) {}

  get(key: string) {
    return this.kept.get(key) ?? null;
  }
  set(key: string, text: string) {
    if (this.mood === 'refuses') return 'refused';
    if (this.mood === 'forgets') text = text.slice(0, -7);
    const before = this.kept.has(key) ? key.length + this.kept.get(key)!.length : 0;
    if (this.size - before + key.length + text.length > this.limit) return 'full';
    this.kept.set(key, text);
    return 'kept';
  }
  remove(key: string) {
    this.kept.delete(key);
  }
  keys() {
    return [...this.kept.keys()];
  }

  get size() {
    return [...this.kept].reduce((sum, [key, text]) => sum + key.length + text.length, 0);
  }
  /** Changes one letter in the middle, as a failing disk would. */
  damage(key: string) {
    const text = this.kept.get(key)!;
    const at = Math.floor(text.length * 0.6);
    this.kept.set(key, text.slice(0, at) + (text[at] === '#' ? '%' : '#') + text.slice(at + 1));
  }
}

export class FakePrivateStore implements PrivateStore {
  readonly docs = new Map<string, Doc>();
  /** 'unsure' answers from a cache that may be old, 'away' cannot be reached, 'closed' never will. */
  mood: 'works' | 'unsure' | 'away' | 'closed' = 'works';
  /** The ids of everything that was saved, in order. */
  readonly saved: string[] = [];

  private check() {
    if (this.mood === 'away') throw new StoreError('unavailable', false);
    if (this.mood === 'closed') throw new StoreError('revoked', true);
  }
  async list() {
    this.check();
    return this.mood === 'unsure' ? null : new Map(this.docs);
  }
  async load(id: string) {
    this.check();
    return this.mood === 'unsure' ? null : this.docs.get(id);
  }
  async save(id: string, doc: Doc) {
    this.check();
    // The real one only takes plain data, up to a size.
    const text = JSON.stringify(doc);
    if (text.length > 256 * 1024) throw new StoreError('invalid_argument', true);
    this.docs.set(id, JSON.parse(text) as Doc);
    this.saved.push(id);
  }
}
