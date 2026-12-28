import type { ProblemGroup } from './engineering';

/** The places in the phone lab. Each one holds the choices that belong together. */
export type StationId =
  | 'drawing'
  | 'materials'
  | 'display'
  | 'optics'
  | 'core'
  | 'power'
  | 'features'
  | 'software'
  | 'brand';

export interface StationInfo {
  id: StationId;
  /** Full name, for headings and links. */
  name: string;
  /** One short word for the rail. */
  short: string;
  /** What is decided here, in a few words. */
  about: string;
}

/** In the order they stand in the lab. */
export const stations: StationInfo[] = [
  { id: 'drawing', name: 'Drawing board', short: 'Shape', about: 'Size, corners and edges' },
  { id: 'materials', name: 'Materials bench', short: 'Body', about: 'Frame and back' },
  { id: 'display', name: 'Display bench', short: 'Screen', about: 'Panel, sharpness and glass' },
  { id: 'optics', name: 'Optics bench', short: 'Cameras', about: 'Lenses, front and back' },
  { id: 'core', name: 'Core bench', short: 'Chip', about: 'Chip, memory, radio and cooling' },
  { id: 'power', name: 'Power bench', short: 'Battery', about: 'Battery and charging' },
  {
    id: 'features',
    name: 'Features wall',
    short: 'Features',
    about: 'Unlock, water, sound and keys',
  },
  { id: 'software', name: 'Software desk', short: 'System', about: 'System and support promise' },
  { id: 'brand', name: 'Brand desk', short: 'Looks', about: 'Colour, pattern, logo and name' },
];
export const stationBy = (id: StationId) => stations.find((s) => s.id === id)!;

/** What the features wall decides about the insides, in the words of parts and problems. */
const FEATURES =
  /water|unlock|finger|face|code|reader|speaker|ringer|stereo|buzz|taps|pay in|stylus|splash|FM radio/i;

/**
 * Where a problem is solved. A few depend on what the problem is about, so the
 * title is asked too. The box has a screen of its own.
 */
export function stationOf(group: ProblemGroup, title = ''): StationId | null {
  if (group === 'inside') {
    if (/batter|charg|power bank|runs flat/i.test(title)) return 'power';
    return FEATURES.test(title) ? 'features' : 'core';
  }
  if (group === 'details') return /charg|port|plug|pins/i.test(title) ? 'power' : 'features';
  const at: Record<Exclude<ProblemGroup, 'inside' | 'details'>, StationId | null> = {
    body: 'drawing',
    frame: 'materials',
    back: 'materials',
    display: 'display',
    front: 'optics',
    camera: 'optics',
    brand: 'brand',
    box: null,
  };
  return at[group];
}
