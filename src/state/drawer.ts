/** A place that keeps text by name: the browser's own storage, or a stand-in for it. */
export interface Drawer {
  /** False when everything in it is gone once the page closes. */
  readonly lasting: boolean;
  get(key: string): string | null;
  /** 'full' when there is no room left, 'refused' when it will not take anything. */
  set(key: string, text: string): 'kept' | 'full' | 'refused';
  remove(key: string): void;
  keys(): string[];
}

/** The browser's storage, or one that lasts for this visit where a page may not use that. */
export function browserDrawer(): Drawer {
  const storage = findStorage();
  if (!storage) return memoryDrawer();
  return {
    lasting: true,
    get: (key) => {
      try {
        return storage.getItem(key);
      } catch {
        return null;
      }
    },
    set: (key, text) => {
      try {
        storage.setItem(key, text);
        return 'kept';
      } catch (e) {
        return isFull(e) ? 'full' : 'refused';
      }
    },
    remove: (key) => {
      try {
        storage.removeItem(key);
      } catch {
        // Nothing to do: what cannot be removed is simply still there.
      }
    },
    keys: () => {
      try {
        return Array.from({ length: storage.length }, (_, i) => storage.key(i)!);
      } catch {
        return [];
      }
    },
  };
}

export function memoryDrawer(): Drawer {
  const kept = new Map<string, string>();
  return {
    lasting: false,
    get: (key) => kept.get(key) ?? null,
    set: (key, text) => {
      kept.set(key, text);
      return 'kept';
    },
    remove: (key) => void kept.delete(key),
    keys: () => [...kept.keys()],
  };
}

/** Only touching it shows whether it can be used: sandboxed pages throw at the first look. */
function findStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    const storage = window.localStorage;
    // Something in it already means it works. An empty one may be a dummy that takes nothing.
    if (storage.length > 0) return storage;
    storage.setItem('tech-tycoon/try', '1');
    storage.removeItem('tech-tycoon/try');
    return storage;
  } catch {
    return null;
  }
}

function isFull(e: unknown): boolean {
  return (
    e instanceof DOMException &&
    (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}
