/**
 * A store that belongs to the player and follows them between devices. The page the
 * game is published on can lend us one; anywhere else there is none, and the game
 * does without. Nothing here is ever waited for before the game starts.
 */

/** One document: plain data with an id of its own. */
export type Doc = Record<string, unknown>;

export interface PrivateStore {
  /** Everything in it, by id. Null when it cannot say for certain yet. */
  list(): Promise<Map<string, Doc> | null>;
  /** One document. `undefined` when there is none, null when it cannot say for certain. */
  load(id: string): Promise<Doc | undefined | null>;
  /** Puts a document in place of the old one. Rejects with a `StoreError`. */
  save(id: string, doc: Doc): Promise<void>;
}

export class StoreError extends Error {
  /** `lasting` when trying again during this visit is no use. */
  constructor(
    message: string,
    readonly lasting: boolean,
  ) {
    super(message);
  }
}

/** Letters one document may hold, a little under the store's own limit of 256 KiB. */
export const DOC_LIMIT = 250_000;

/** The parts of the page's own `claude.use('db')` and `claude.use('user')` that we call. */
interface Snapshot {
  id: string;
  exists: boolean;
  data(): Doc | undefined;
  metadata: { fromCache: boolean };
}
interface Collection {
  get(): Promise<{ docs: Snapshot[]; metadata: { fromCache: boolean } }>;
  doc(id: string): { get(): Promise<Snapshot>; set(doc: Doc): Promise<void> };
}
interface Page {
  use(name: 'db'): Promise<{ collection(path: string): Collection } | null>;
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>;
}

const page = () => (globalThis as { claude?: Partial<Page> }).claude;
export const mayHavePrivateStore = () => typeof page()?.use === 'function';

/** The player's own store, or null when this page has none for them. Can take a minute. */
export async function findPrivateStore(): Promise<PrivateStore | null> {
  const host = page();
  if (typeof host?.use !== 'function') return null;
  try {
    const [db, user] = await Promise.all([host.use('db'), host.use('user')]);
    const id = db && user && (await user.id());
    // Only this path is private, so without an id nothing is stored at all.
    return id ? privateStore(db.collection(`data/users/${id}`)) : null;
  } catch {
    return null;
  }
}

function privateStore(mine: Collection): PrivateStore {
  return {
    list: () =>
      inTime(async () => {
        const all = await mine.get();
        // A copy from an earlier visit may be out of date, and an empty one may be wrong.
        if (all.metadata.fromCache) return null;
        return new Map(all.docs.map((d) => [d.id, d.data() ?? {}]));
      }),
    load: (id) =>
      inTime(async () => {
        const found = await mine.doc(id).get();
        if (found.metadata.fromCache) return null;
        return found.exists ? found.data() : undefined;
      }),
    save: (id, doc) => inTime(() => mine.doc(id).set(doc)),
  };
}

const PATIENCE = 20_000;
/** These do not get better by asking again. */
const LASTING = [
  'invalid_argument',
  'revoked',
  'not_granted',
  'capability_disabled',
  'capability_removed',
  'transform_error',
];

/** Runs a call to the store. One that never answers counts as failed. */
async function inTime<T>(call: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new StoreError('No answer', false)), PATIENCE);
  });
  try {
    return await Promise.race([call(), late]);
  } catch (e) {
    if (e instanceof StoreError) throw e;
    const code = String((e as { code?: unknown } | null)?.code ?? 'unknown');
    throw new StoreError(code, LASTING.includes(code));
  } finally {
    clearTimeout(timer);
  }
}
