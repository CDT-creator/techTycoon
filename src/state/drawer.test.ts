import { afterEach, expect, it, vi } from 'vitest';
import { browserDrawer } from './drawer';

afterEach(() => vi.unstubAllGlobals());

/** A browser's storage that holds so many letters in all. */
function storage(limit = Infinity) {
  const kept = new Map<string, string>();
  return {
    get length() {
      return kept.size;
    },
    key: (i: number) => [...kept.keys()][i] ?? null,
    getItem: (key: string) => kept.get(key) ?? null,
    removeItem: (key: string) => void kept.delete(key),
    setItem: (key: string, text: string) => {
      if (key.length + text.length > limit) throw new DOMException('', 'QuotaExceededError');
      kept.set(key, text);
    },
  };
}

it('uses what the browser has', () => {
  const localStorage = storage(100);
  vi.stubGlobal('window', { localStorage });
  const drawer = browserDrawer();
  expect(drawer.lasting).toBe(true);
  expect(drawer.keys()).toEqual([]);
  expect(drawer.set('a', 'text')).toBe('kept');
  expect(drawer.set('b', 'x'.repeat(200))).toBe('full');
  expect([drawer.keys(), drawer.get('a'), drawer.get('b')]).toEqual([['a'], 'text', null]);
});

it('keeps the game for this visit where a page may not store anything', () => {
  const shut = {
    get localStorage() {
      throw new DOMException('', 'SecurityError');
    },
  };
  for (const window of [shut, {}, { localStorage: null }, { localStorage: storage(0) }]) {
    vi.stubGlobal('window', window);
    const drawer = browserDrawer();
    expect(drawer.lasting).toBe(false);
    expect(drawer.set('a', 'text')).toBe('kept');
    expect(drawer.get('a')).toBe('text');
  }
});
