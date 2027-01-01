/**
 * Turns saved text back into a game. Saves can be old, cut short or edited by hand,
 * so every value is checked and anything missing or odd gets its usual value.
 */
import { type ChoiceGroup, choices } from '../design/catalog';
import { isDay } from '../design/days';
import { newPhone } from '../design/defaults';
import { limits } from '../design/engineering';
import { mostSupport } from '../design/selwick';
import { parts } from '../design/shelves';
import type { BuyerId, Company, PhoneDesign } from '../design/types';
import { packed } from '../business/pack';
import { repairBusiness } from '../business/repair';
import { ontoShelves } from '../business/standing';
import { withoutStrayClaims } from '../business/trials/claims/kinds';
import { readClaims } from '../business/trials/repair';
import type { DiaryEntry, Game, SaveData, Settings } from './types';

export const defaultSettings: Settings = {
  music: true,
  musicVolume: 0.6,
  track: 'auto',
  sounds: true,
  buzzes: true,
  quality: 'auto',
  units: 'metric',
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

/** The words of a design that have to come from a list, by where they stand. */
const WORDS: Record<string, ChoiceGroup> = {
  'body.profile': 'profile',
  'frame.finish': 'finish',
  'back.finish': 'finish',
  'back.pattern': 'pattern',
  'display.cutout': 'cutout',
  'display.wallpaper': 'wallpaper',
  'front.button': 'frontButton',
  'camera.arrangement': 'arrangement',
  'camera.housing': 'housing',
  'camera.place': 'cameraPlace',
  'camera.flash': 'flash',
  'details.port': 'port',
  'details.grille': 'grille',
  'details.sideKey': 'sideKey',
  'inside.unlock': 'unlock',
  'inside.speakers': 'speakers',
  'inside.haptics': 'haptics',
  'inside.water': 'water',
  'brand.place': 'logoPlace',
  'brand.finish': 'logoFinish',
  'box.style': 'boxStyle',
  'box.art': 'boxArt',
  'box.pattern': 'boxPattern',
  'box.print': 'boxPrint',
  'box.tray': 'tray',
  'box.seal': 'seal',
};
/** The amounts that have a slider, by where they stand. */
const SLIDERS: Record<string, keyof typeof limits> = {
  'body.width': 'width',
  'body.height': 'height',
  'body.thickness': 'thickness',
  'body.radius': 'radius',
  'body.backCurve': 'backCurve',
  'back.patternStrength': 'patternStrength',
  'display.brightness': 'brightness',
  'display.bezelSide': 'bezelSide',
  'display.bezelTop': 'bezelTop',
  'display.bezelBottom': 'bezelBottom',
  'display.curve': 'curve',
  'camera.bump': 'bump',
  'camera.scale': 'scale',
  'inside.battery': 'battery',
  'brand.size': 'logoSize',
  'box.room': 'room',
};
/** No back has room for more. */
const LENSES = 5;
/** Ink as `ui/lab/sheet/signature.ts` packs it. */
const INK = /^[(-z ]{1,1200}$/;

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const isInk = (v: unknown): v is string => typeof v === 'string' && INK.test(v);
const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** One saved value, or the usual one where it is of another type or a word nobody knows. */
function checked(usual: unknown, saved: unknown, at: string): unknown {
  if (typeof usual === 'number') {
    if (typeof saved !== 'number' || !Number.isFinite(saved)) return usual;
    const slider = SLIDERS[at];
    return slider ? Math.min(limits[slider].max, Math.max(limits[slider].min, saved)) : saved;
  }
  if (typeof saved !== typeof usual) return usual;
  const group = WORDS[at];
  if (group) return choices[group].some((o) => o.id === saved) ? saved : usual;
  // A colour goes straight to the 3D view and the page, so it has to be a real one.
  const colour = typeof usual === 'string' && HEX.test(usual);
  return colour && !HEX.test(saved as string) ? usual : saved;
}

/** Keep saved values only where they are what the design expects. */
function merge(base: unknown, saved: unknown, at = ''): unknown {
  if (Array.isArray(base))
    return Array.isArray(saved) ? saved.filter((v) => typeof v === 'string') : base;
  if (!isObject(base)) return checked(base, saved, at);
  if (!isObject(saved)) return base;
  return Object.fromEntries(
    Object.entries(base).map(([k, v]) => [k, merge(v, saved[k], at ? `${at}.${k}` : k)]),
  );
}

/** Fill in anything missing, so older or damaged designs still open. */
export function repairDesign(raw: unknown): PhoneDesign | null {
  if (!isObject(raw) || raw.kind !== 'phone' || typeof raw.id !== 'string') return null;
  const usual = newPhone();
  const design = merge(usual, raw) as PhoneDesign;
  const { support } = design.software;
  const lenses = design.camera.lenses.slice(0, LENSES);
  const locked = design.stage === 'locked';
  const claims = readClaims(isObject(raw.box) ? raw.box.claims : undefined, design.year);
  const own = list(raw.own).filter(
    (key): key is string => typeof key === 'string' && parts.has(key),
  );
  return withoutStrayClaims({
    ...design,
    aim: BUYERS.includes(design.aim) ? design.aim : usual.aim,
    stage: locked ? 'locked' : 'draft',
    ...(isDay(raw.day) && { day: raw.day }),
    ...(own.length > 0 && { own }),
    ...(typeof raw.after === 'string' && { after: raw.after }),
    // Older saves kept no date of signing. The last change is the nearest to it.
    ...(locked && { signedAt: time(raw.signedAt) || design.updatedAt }),
    ...(locked && isInk(raw.signature) && { signature: raw.signature }),
    software: { support: Math.min(mostSupport(design.year), Math.max(1, Math.round(support))) },
    camera: { ...design.camera, lenses: lenses.length ? lenses : usual.camera.lenses },
    ...(claims.length > 0 && { box: { ...design.box, claims } }),
  });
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
  const business = repairBusiness(raw.business, designs);
  const diary = repairDiary(raw.diary);
  const opening = diary.find(({ key }) => key === 'open')?.at ?? 0;
  return {
    company,
    designs: business
      ? designs.map((d) => ontoShelves(d, business, d.createdAt < opening))
      : designs,
    diary,
    ...(business && { business }),
    lastSeen: time(raw.lastSeen),
  };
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

/** A game as it is written down, with the long history of the company in few letters. */
export const written = (game: Game | null) =>
  game?.business ? { ...game, business: packed(game.business) } : game;

/** Only what belongs to the company, and only the fields we keep. */
export const gameOf = (s: SaveData, lastSeen = s.lastSeen): Game | null =>
  s.company && {
    company: s.company,
    designs: s.designs,
    diary: s.diary,
    ...(s.business && { business: s.business }),
    lastSeen,
  };
