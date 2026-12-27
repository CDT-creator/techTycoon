/**
 * Turns saved text back into a game. Saves can be old, cut short or edited by hand,
 * so every value is checked and anything missing or odd gets its usual value.
 */
import { newPhone } from '../design/defaults';
import type { BuyerId, Company, PhoneDesign } from '../design/types';
import type { DiaryEntry, Game, SaveData, Settings } from './types';

export const defaultSettings: Settings = {
  music: true,
  musicVolume: 0.6,
  track: 'auto',
  sounds: true,
  quality: 'auto',
  units: 'metric',
  showSpeed: false,
};

const HEX = /^#[0-9a-f]{6}$/i;
const BUYERS: readonly BuyerId[] = ['students', 'everyday', 'creators', 'power', 'business'];
/** Settings that are one word out of a few. */
const CHOICES: Partial<Record<keyof Settings, readonly string[]>> = {
  quality: ['auto', 'low', 'medium', 'high'],
  units: ['metric', 'imperial'],
};
const RANGES: Partial<Record<keyof Settings, readonly [low: number, high: number]>> = {
  musicVolume: [0, 1],
};

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Keep saved values only where they have the type the design expects. */
function merge(base: unknown, saved: unknown): unknown {
  if (Array.isArray(base))
    return Array.isArray(saved) ? saved.filter((v) => typeof v === 'string') : base;
  if (isObject(base)) {
    if (!isObject(saved)) return base;
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, merge(v, saved[k])]));
  }
  if (typeof base === 'number') return Number.isFinite(saved) ? saved : base;
  // A colour goes straight to the 3D view and the page, so it has to be a real one.
  if (typeof base === 'string' && HEX.test(base))
    return typeof saved === 'string' && HEX.test(saved) ? saved : base;
  return typeof saved === typeof base ? saved : base;
}

/** Fill in anything missing, so older or damaged designs still open. */
export function repairDesign(raw: unknown): PhoneDesign | null {
  if (!isObject(raw) || raw.kind !== 'phone' || typeof raw.id !== 'string') return null;
  const usual = newPhone();
  const design = merge(usual, raw) as PhoneDesign;
  const { support } = design.software;
  return {
    ...design,
    aim: BUYERS.includes(design.aim) ? design.aim : usual.aim,
    stage: design.stage === 'locked' ? 'locked' : 'draft',
    software: { support: Math.min(4, Math.max(1, Math.round(support))) },
  };
}

function repairCompany(raw: unknown): Company | null {
  if (!isObject(raw) || typeof raw.name !== 'string') return null;
  const usual: Company = { founder: '', name: '', logo: 'monogram', colour: '#f2663c' };
  return merge(usual, raw) as Company;
}

function repairDiary(raw: unknown): DiaryEntry[] {
  return list(raw).flatMap((e) => {
    if (!isObject(e) || typeof e.text !== 'string' || typeof e.at !== 'number') return [];
    const { at, text, designId } = e;
    const key = typeof e.key === 'string' ? e.key : `${at}`;
    return [{ at, key, text, ...(typeof designId === 'string' ? { designId } : {}) }];
  });
}

/** The company, phones and diary out of any save. Null when there is no company in it. */
export function repairGame(raw: unknown): Game | null {
  if (!isObject(raw)) return null;
  const designs = list(raw.designs)
    .map(repairDesign)
    .filter((d) => d !== null);
  // Phones without a readable company are still worth keeping.
  const lost: Company = { founder: '', name: 'My company', logo: 'monogram', colour: '#f2663c' };
  const company = repairCompany(raw.company) ?? (designs.length ? lost : null);
  if (!company) return null;
  return { company, designs, diary: repairDiary(raw.diary), lastSeen: time(raw.lastSeen) };
}

/** Keeps settings that make sense and fills in the rest. Settings we no longer have are dropped. */
export function cleanSettings(raw: unknown): Settings {
  const saved = isObject(raw) ? raw : {};
  const kept = Object.entries(defaultSettings).map(([key, usual]) => {
    const value = saved[key];
    if (typeof value !== typeof usual || Number.isNaN(value)) return [key, usual];
    const range = RANGES[key as keyof Settings];
    if (range) return [key, Math.min(range[1], Math.max(range[0], value as number))];
    const allowed = CHOICES[key as keyof Settings];
    return [key, !allowed || allowed.includes(value as string) ? value : usual];
  });
  return Object.fromEntries(kept) as Settings;
}

/** Reads the text of a whole save: the one of the first version, or what is in a save code. */
export function parseSave(text: string | null): SaveData | null {
  if (!text) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (!isObject(raw) || raw.version !== 1) return null;
    const settings = cleanSettings(raw.settings);
    const none = { company: null, designs: [], diary: [], lastSeen: time(raw.lastSeen) };
    return { version: 1, ...(repairGame(raw) ?? none), settings };
  } catch {
    return null;
  }
}

/** Only what belongs to the company, and only the fields we keep. */
export const gameOf = (s: SaveData, lastSeen = s.lastSeen): Game | null =>
  s.company && { company: s.company, designs: s.designs, diary: s.diary, lastSeen };
