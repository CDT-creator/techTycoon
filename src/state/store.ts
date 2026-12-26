import { create } from 'zustand';
import { newPhone } from '../design/defaults';
import type { Company, PhoneDesign } from '../design/types';
import type { Quality } from '../three/studio';
import { loadSave, writeSave } from './save';

export type Screen =
  | { name: 'welcome' }
  | { name: 'home' }
  | { name: 'design'; id: string }
  | { name: 'box'; id: string }
  | { name: 'unbox'; id: string }
  | { name: 'device'; id: string }
  | { name: 'compare'; ids: string[] }
  | { name: 'settings' };

/** One line of the "here is what you did" recap. */
export interface DiaryEntry {
  at: number;
  /** Entries with the same key replace each other while they are recent. */
  key: string;
  text: string;
  designId?: string;
}

export interface Settings {
  music: boolean;
  musicVolume: number;
  track: string;
  sounds: boolean;
  quality: Quality;
  theme: 'auto' | 'light' | 'dark';
  units: 'metric' | 'imperial';
  showSpeed: boolean;
}

/** What is kept between visits. Bump `version` and migrate in save.ts. */
export interface SaveData {
  version: 1;
  company: Company | null;
  designs: PhoneDesign[];
  diary: DiaryEntry[];
  settings: Settings;
  lastSeen: number;
}

export interface GameState extends SaveData {
  stack: Screen[];
  past: PhoneDesign[];
  future: PhoneDesign[];
  /** When the previous visit ended; the recap covers entries up to then. */
  previousVisit: number;
  /** True while the browser refuses to store the game. */
  saveFailed: boolean;

  go(screen: Screen): void;
  replace(screen: Screen): void;
  back(): void;
  found(company: Company): void;
  setSettings(s: Partial<Settings>): void;
  /** Make a new design, open it and return its id. */
  start(design?: Partial<PhoneDesign>): string;
  /**
   * Change a design. Calls with the same `group` within a second share one undo
   * step, so dragging a slider is undone in one go. `note` goes in the diary.
   */
  edit(id: string, change: (d: PhoneDesign) => PhoneDesign, group?: string, note?: string): void;
  undo(): void;
  redo(): void;
  duplicate(id: string): string | null;
  remove(id: string): void;
  restore(design: PhoneDesign): void;
  note(key: string, text: string, designId?: string): void;
}

export const defaultSettings: Settings = {
  music: true,
  musicVolume: 0.6,
  track: 'auto',
  sounds: true,
  quality: 'auto',
  theme: 'auto',
  units: 'metric',
  showSpeed: false,
};

const HISTORY = 60;
const DIARY = 80;
const saved = loadSave();
let lastGroup = '';
let lastEdit = 0;

export const useGame = create<GameState>()((set, get) => ({
  version: 1,
  company: saved?.company ?? null,
  designs: saved?.designs ?? [],
  diary: saved?.diary ?? [],
  settings: { ...defaultSettings, ...saved?.settings },
  lastSeen: Date.now(),
  previousVisit: saved?.lastSeen ?? 0,
  saveFailed: false,
  stack: [saved?.company ? { name: 'home' } : { name: 'welcome' }],
  past: [],
  future: [],

  go: (screen) => set((s) => ({ stack: [...s.stack, screen], ...freshHistory(s.stack, screen) })),
  replace: (screen) =>
    set((s) => ({ stack: [...s.stack.slice(0, -1), screen], ...freshHistory(s.stack, screen) })),
  back: () => set((s) => (s.stack.length > 1 ? { stack: s.stack.slice(0, -1) } : {})),

  found: (company) => {
    set({ company, stack: [{ name: 'home' }] });
    get().note('company', `Founded ${company.name}`);
  },
  setSettings: (settings) => set((s) => ({ settings: { ...s.settings, ...settings } })),

  start: (over) => {
    const design = newPhone(over);
    set((s) => ({ designs: [design, ...s.designs] }));
    get().note(`new:${design.id}`, `Started designing ${design.name}`, design.id);
    get().go({ name: 'design', id: design.id });
    return design.id;
  },

  edit: (id, change, group, note) => {
    const before = get().designs.find((d) => d.id === id);
    if (!before) return;
    const after = change(before);
    if (after === before) return;
    const now = Date.now();
    const joined = !!group && group === lastGroup && now - lastEdit < 1000;
    lastGroup = group ?? '';
    lastEdit = now;
    set((s) => ({
      designs: s.designs.map((d) => (d.id === id ? { ...after, updatedAt: now } : d)),
      past: joined ? s.past : [...s.past, before].slice(-HISTORY),
      future: [],
    }));
    if (note) get().note(`${id}:${group ?? note}`, note, id);
  },
  undo: () => step(set, get, 'past', 'future'),
  redo: () => step(set, get, 'future', 'past'),

  duplicate: (id) => {
    const from = get().designs.find((d) => d.id === id);
    if (!from) return null;
    const { id: newId, createdAt, updatedAt } = newPhone();
    const copy = {
      ...structuredClone(from),
      id: newId,
      createdAt,
      updatedAt,
      name: `${from.name} copy`,
    };
    set((s) => ({ designs: [copy, ...s.designs] }));
    get().note(`new:${newId}`, `Made a copy of ${from.name}`, newId);
    return newId;
  },
  remove: (id) => {
    const d = get().designs.find((x) => x.id === id);
    set((s) => ({ designs: s.designs.filter((x) => x.id !== id) }));
    if (d) get().note(`gone:${id}`, `Scrapped ${d.name}`);
  },
  restore: (design) =>
    set((s) => ({ designs: [design, ...s.designs.filter((d) => d.id !== design.id)] })),

  note: (key, text, designId) =>
    set((s) => ({
      diary: [
        { at: Date.now(), key, text, ...(designId ? { designId } : {}) },
        ...s.diary.filter((e) => e.key !== key),
      ].slice(0, DIARY),
    })),
}));

/** Undo steps belong to one design, so they are dropped when another opens. */
function freshHistory(stack: Screen[], next: Screen) {
  const last = [...stack].reverse().find((s) => 'id' in s);
  const same = last && 'id' in last && 'id' in next && last.id === next.id;
  return same || !('id' in next) ? {} : { past: [], future: [] };
}

function step(
  set: (s: Partial<GameState>) => void,
  get: () => GameState,
  from: 'past' | 'future',
  to: 'past' | 'future',
) {
  const s = get();
  const target = s[from].at(-1);
  if (!target) return;
  const current = s.designs.find((d) => d.id === target.id);
  if (!current) return;
  lastGroup = '';
  set({
    designs: s.designs.map((d) => (d.id === target.id ? target : d)),
    [from]: s[from].slice(0, -1),
    [to]: [...s[to], current],
  });
}

/** Autosave: shortly after any change, and when the app is put away. */
let timer: ReturnType<typeof setTimeout> | undefined;
const flush = () => {
  clearTimeout(timer);
  timer = undefined;
  const saveFailed = !writeSave(useGame.getState());
  if (saveFailed !== useGame.getState().saveFailed) useGame.setState({ saveFailed });
};
useGame.subscribe((s, p) => {
  if (
    s.company === p.company &&
    s.designs === p.designs &&
    s.diary === p.diary &&
    s.settings === p.settings
  )
    return;
  timer ??= setTimeout(flush, 600);
});
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => document.hidden && flush());
