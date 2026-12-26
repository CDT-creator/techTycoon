import { newPhone } from '../design/defaults';
import type { PhoneDesign } from '../design/types';
import type { SaveData } from './store';

const KEY = 'tech-tycoon/save';

/** Fill in anything missing, so older or damaged designs still open. */
export function repairDesign(raw: unknown): PhoneDesign | null {
  if (!isObject(raw) || raw.kind !== 'phone' || typeof raw.id !== 'string') return null;
  return merge(newPhone(), raw) as PhoneDesign;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Keep saved values only where they have the type the design expects. */
function merge(base: unknown, saved: unknown): unknown {
  if (Array.isArray(base))
    return Array.isArray(saved) ? saved.filter((v) => typeof v === 'string') : base;
  if (isObject(base)) {
    if (!isObject(saved)) return base;
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, merge(v, saved[k])]));
  }
  if (typeof base === 'number') return Number.isFinite(saved) ? saved : base;
  return typeof saved === typeof base ? saved : base;
}

export function parseSave(text: string | null): SaveData | null {
  if (!text) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (!isObject(raw) || raw.version !== 1) return null;
    const list = (v: unknown) => (Array.isArray(v) ? v : []);
    const c = raw.company;
    return {
      version: 1,
      company:
        isObject(c) && typeof c.name === 'string'
          ? (merge(
              { founder: '', name: '', logo: 'monogram', colour: '#f2663c' },
              c,
            ) as SaveData['company'])
          : null,
      designs: list(raw.designs)
        .map(repairDesign)
        .filter((d) => d !== null),
      diary: list(raw.diary).filter(
        (e) => isObject(e) && typeof e.text === 'string' && typeof e.at === 'number',
      ),
      settings: (isObject(raw.settings) ? raw.settings : {}) as unknown as SaveData['settings'],
      lastSeen: typeof raw.lastSeen === 'number' ? raw.lastSeen : 0,
    };
  } catch {
    return null;
  }
}

export function loadSave(): SaveData | null {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Returns false when the browser would not store it. */
export function writeSave(s: SaveData): boolean {
  const { version, company, designs, diary, settings } = s;
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ version, company, designs, diary, settings, lastSeen: Date.now() }),
    );
    return true;
  } catch {
    return false;
  }
}
