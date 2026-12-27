import { afterEach, describe, expect, it, vi } from 'vitest';
import { findPrivateStore, mayHavePrivateStore, StoreError } from './privateStore';

/** A page that lends us what a published one would. */
function lend(use: (name: string) => Promise<unknown>) {
  vi.stubGlobal('claude', { use });
}
/** Documents by path, the way the page's own store keeps them. */
function database(docs: Record<string, object>, fromCache = false) {
  const snapshot = (path: string) => ({
    id: path.split('/').at(-1)!,
    exists: path in docs,
    data: () => docs[path],
    metadata: { fromCache },
  });
  return {
    collection: (path: string) => ({
      get: async () => ({
        docs: Object.keys(docs)
          .filter((key) => key.startsWith(`${path}/`))
          .map(snapshot),
        metadata: { fromCache },
      }),
      doc: (id: string) => ({
        get: async () => snapshot(`${path}/${id}`),
        set: async (doc: object) => void (docs[`${path}/${id}`] = doc),
      }),
    }),
  };
}
const page =
  (db: unknown, id: string | null = 'u_1') =>
  async (name: string) =>
    name === 'db' ? db : { id: async () => id };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the store a page can lend us', () => {
  it('is not there on an ordinary page', async () => {
    expect(mayHavePrivateStore()).toBe(false);
    expect(await findPrivateStore()).toBeNull();
  });

  it('is not used without a store, or without a player to keep it for', async () => {
    for (const use of [page(null), page(database({}), null), async () => null]) {
      lend(use);
      expect(await findPrivateStore()).toBeNull();
    }
    lend(() => Promise.reject(new Error('no')));
    expect(await findPrivateStore()).toBeNull();
  });

  it('keeps everything under the player’s own path', async () => {
    const docs: Record<string, object> = { 'data/users/u_2/slot-1': { theirs: true } };
    lend(page(database(docs)));
    const store = (await findPrivateStore())!;
    await store.save('slot-1', { form: 1 });
    expect(Object.keys(docs)).toEqual(['data/users/u_2/slot-1', 'data/users/u_1/slot-1']);
    expect(await store.load('slot-1')).toEqual({ form: 1 });
    expect(await store.load('slot-2')).toBeUndefined();
    expect([...(await store.list())!]).toEqual([['slot-1', { form: 1 }]]);
  });

  it('does not take an answer from the cache for certain', async () => {
    lend(page(database({}, true)));
    const store = (await findPrivateStore())!;
    expect(await store.list()).toBeNull();
    expect(await store.load('slot-1')).toBeNull();
  });

  it('knows which refusals are for good', async () => {
    const refuse = (code: string) => {
      const get = () => Promise.reject({ code, message: '' });
      lend(page({ collection: () => ({ get }) }));
      return findPrivateStore().then((s) => s!.list().catch((e: StoreError) => e.lasting));
    };
    expect(await refuse('unavailable')).toBe(false);
    expect(await refuse('quota_exceeded')).toBe(false);
    expect(await refuse('something new')).toBe(false);
    expect(await refuse('revoked')).toBe(true);
    expect(await refuse('invalid_argument')).toBe(true);
  });

  it('gives up on a call that is never answered', async () => {
    vi.useFakeTimers();
    lend(page({ collection: () => ({ get: () => new Promise(() => {}) }) }));
    const store = (await findPrivateStore())!;
    const answer = store.list().catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await answer).toBeInstanceOf(StoreError);
  });
});
