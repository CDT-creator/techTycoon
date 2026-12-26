import type { Hex } from '../../design/types';
import { parseHex } from './colour';

const KEY = 'tech-tycoon/colours';
const KEEP = 8;

let list = load();
const watchers = new Set<() => void>();

function load(): Hex[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.map((v) => parseHex(String(v))).filter((v) => v !== null) : [];
  } catch {
    return [];
  }
}

/** Colours used lately, shared by every colour grid. */
export const recent = {
  list: () => list,
  watch(fn: () => void) {
    watchers.add(fn);
    return () => watchers.delete(fn);
  },
  add(hex: Hex) {
    list = [hex, ...list.filter((h) => h !== hex)].slice(0, KEEP);
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      // Storage may be blocked. The list still works until the page closes.
    }
    watchers.forEach((fn) => fn());
  },
};
