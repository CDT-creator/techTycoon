import { catalog, type ChoiceGroup, choices } from '../../design/catalog';
import type { Amount, Lens, Material, Option } from '../../design/catalog/types';
import { type Arriving, firstOut, isOut, type Shelves } from '../../design/days';
import { parts } from '../../design/shelves';
import type { PhoneDesign } from '../../design/types';
import { FIRST_YEAR, LAST_YEAR } from '../../design/years';
import type { Focus } from '../../three/phone/model';
import { blankPhone } from './blank';

interface EraWords {
  title: string;
  text: string;
  /** The parts it speaks of, by their keys. It is true once they are all out. */
  of?: string[];
}
/** What phones were like, as a headline and a sentence. */
// prettier-ignore
export const eras: Record<number, EraWords> = {
  2007: { title: 'Touch arrives', text: 'Small screens, thick bodies and one app at a time. Most people still type on keys.' },
  2008: { title: 'Dressed in leather', text: 'Leather backs make a phone look like a diary, and OLED screens show what black is.', of: ['backs/leather', 'panels/oledEarly'] },
  2009: { title: 'Fewer buttons', text: 'The screen takes over the front. You can charge without a cable, if you have all night.', of: ['wireless/5'] },
  2010: { title: 'Glass on both sides', text: 'Screens get so sharp that the dots vanish. So does the back, if you drop it.', of: ['resolutions/dense640', 'backs/glass'] },
  2011: { title: 'Two brains', text: 'Chips gain a second core, and the phone replaces the camera in your drawer.', of: ['chips/flare2'] },
  2012: { title: 'Every size, every colour', text: 'Screens pass four inches, plastic goes bright and nobody agrees on what is too big.' },
  2013: { title: 'Unlocked by a finger', text: 'Codes give way to fingerprints, and a few phones survive the sink.', of: ['unlock/home', 'water/ip67'] },
  2014: { title: 'Big is normal', text: 'Five inches stops being a joke. Some screens begin to bend at the sides.', of: ['panels/oledCurved'] },
  2015: { title: 'A plug that fits first time', text: 'Cables work either way up, and metal bodies reach ordinary prices.', of: ['port/reversible'] },
  2016: { title: 'A second camera', text: 'One lens for the view, one for the zoom. Headphone sockets start to go.', of: ['lenses/tele12', 'boxItems/adapter'] },
  2017: { title: 'The border disappears', text: 'Screens stretch to the edges, the home button retires and your face is the key.', of: ['unlock/face'] },
  2018: { title: 'Night turns to day', text: 'Cameras learn to see in the dark, and fingerprint readers hide under the glass.', of: ['unlock/underScreen'] },
  2019: { title: 'More lenses, one hole', text: 'Dear phones carry three cameras on the back. The one on the front moves into the screen.' },
  2020: { title: 'A 5G badge on every box', text: 'The networks get faster. Some boxes get thinner, because the charger has gone.', of: ['modems/5g'] },
  2021: { title: 'Smooth everywhere', text: 'Screens refresh twice as often and nobody can go back. Some backs change colour at the press of a button.', of: ['backs/glassShifting'] },
  2022: { title: 'Cameras get serious', text: 'Sensors reach an inch across, and the bump grows to match.', of: ['lenses/wide1inch'] },
  2023: { title: 'Lighter and quicker', text: 'Titanium trims the weight, and the fastest chargers need ten minutes.', of: ['frames/titaniumClad', 'charge/240'] },
  2024: { title: 'A button comes back', text: 'Camera keys return, and screens stay readable in full sun.', of: ['sideKey/both', 'glasses/clearCoat'] },
  2025: { title: 'Thin again', text: 'New batteries hold more in less space, so phones slim down. Their zooms do not.' },
  2026: { title: 'The state of the art', text: 'Satellite calls, two-nanometre chips and screens brighter than the window behind you.', of: ['modems/5gPlusSatellite', 'chips/anvil11'] },
};

/**
 * The words for a day. Until everything they speak of is out, phones are still like last year's.
 * A year from before the game is described like the first of it.
 */
export function eraOf(shelves: Shelves): EraWords {
  const year = Math.min(Math.max(shelves.year, FIRST_YEAR), LAST_YEAR);
  const now = eras[year]!;
  const isTrue = (now.of ?? []).every((key) => isOut(parts.get(key)!, shelves));
  return isTrue ? now : eras[year - 1]!;
}

/** Something new that year which can be seen, on a blank phone that has it. */
export interface Arrival {
  id: string;
  /** What sort of thing it is, such as "Frame". */
  kind: string;
  name: string;
  blurb: string;
  design: PhoneDesign;
  /** The part of the phone to photograph. */
  part: Focus | 'material' | 'top';
}

type Change = (d: PhoneDesign) => PhoneDesign;
const MOST = 6;

const backOf =
  (m: Material): Change =>
  (d) => ({
    ...d,
    back: { ...d.back, material: m.id, finish: m.finishes[0]!, colour: m.colours[0]! },
    camera: { ...d.camera, colour: m.colours[0]! },
  });
const frameOf =
  (m: Material): Change =>
  (d) => ({ ...d, frame: { material: m.id, finish: m.finishes[0]!, colour: m.colours[0]! } });
const lensOf =
  (l: Lens): Change =>
  (d) => {
    const lenses = l.type === 'wide' ? [l.id] : [d.camera.lenses[0]!, l.id];
    const several = lenses.length > 1;
    return {
      ...d,
      camera: {
        ...d.camera,
        lenses,
        arrangement: several ? 'column' : 'single',
        housing: several ? firstOut(choices.housing, ['pill', 'bar', 'circle'], d) : 'circle',
        colour: '#17181a',
        bump: 1.6,
      },
    };
  };

/** The choices of a group that show on the outside, how to use one and where to look. */
function shown(group: ChoiceGroup, part: Arrival['part'], use: (id: string) => Change, not = '') {
  const list = choices[group].filter((o) => o.id !== not);
  return list.map((o) => ({ ...o, group, part, use: use(o.id) }));
}
const camera =
  (fields: object): Change =>
  (d) => ({ ...d, camera: { ...d.camera, ...fields } });
const details =
  (fields: object): Change =>
  (d) => ({ ...d, details: { ...d.details, ...fields } });
/** How many lenses it takes to see what an arrangement is about. */
const LENSES: Record<string, number> = { row: 2, column: 2, diagonal: 2, square: 4, ring: 4 };
/** A layout of the lens the phone already has, repeated. */
const layout =
  (id: string): Change =>
  (d) =>
    camera({
      arrangement: id,
      lenses: Array<string>(LENSES[id] ?? 3).fill(d.camera.lenses[0]!),
      housing: 'squircle',
      colour: '#17181a',
      bump: 1.6,
    })(d);
const KINDS: Record<string, string> = {
  back: 'Back',
  cutout: 'Screen cutout',
  housing: 'Camera housing',
  frontButton: 'Front button',
  lens: 'Camera',
  arrangement: 'Camera layout',
  frame: 'Frame',
  port: 'Charging plug',
  profile: 'Edge',
  sideKey: 'Side keys',
};

/** Everything that can be seen from outside, with the most telling groups first. */
const seen = [
  ...catalog.backs.map((m) => ({ ...m, group: 'back', part: 'material', use: backOf(m) }) as const),
  ...shown(
    'cutout',
    'top',
    (id) => (d) => ({
      ...d,
      display: { ...d.display, cutout: id as PhoneDesign['display']['cutout'] },
    }),
    'none',
  ),
  ...shown(
    'housing',
    'camera',
    (id) =>
      camera({
        housing: id,
        colour: '#17181a',
        bump: 1.6,
        place: id === 'bar' ? 'centre' : 'left',
      }),
    'none',
  ),
  ...shown('frontButton', 'front', (id) => (d) => ({
    ...d,
    front: { ...d.front, button: id as PhoneDesign['front']['button'] },
  })),
  ...catalog.lenses
    .toSorted((a, b) => b.quality - a.quality)
    .map((l) => ({ ...l, group: 'lens', part: 'camera', use: lensOf(l) }) as const),
  ...shown('arrangement', 'camera', layout, 'single'),
  ...catalog.frames.map((m) => ({ ...m, group: 'frame', part: 'keys', use: frameOf(m) }) as const),
  ...shown('port', 'bottom', (id) => details({ port: id }), 'none'),
  ...shown('profile', 'profile', (id) => (d) => ({
    ...d,
    body: { ...d.body, profile: id as PhoneDesign['body']['profile'] },
  })),
  ...shown('sideKey', 'keys', (id) => details({ sideKey: id }), 'none'),
];

const byKey = new Map(seen.map((o) => [o.key, o]));
/** How a part that shows on the outside is put on a phone, and where to look then, by its key: "backs/leather". */
export const onShow = (key: string): Pick<(typeof seen)[number], 'use' | 'part'> | undefined =>
  byKey.get(key);

/** New things to see in a year, up to a day of it: one of each kind first, then more of the same. */
export function arrivals(shelves: Shelves): Arrival[] {
  const { year, day } = shelves;
  const groups = new Map<string, (typeof seen)[number][]>();
  for (const o of seen)
    if (o.year === year && isOut(o, shelves))
      groups.set(o.group, [...(groups.get(o.group) ?? []), o]);
  const order = Array.from({ length: MOST }, (_, i) =>
    [...groups.values()].flatMap((g) => g[i] ?? []),
  ).flat();
  const blank = blankPhone(year, day);
  return order.slice(0, MOST).map(({ id, group, name, blurb, part, use }) => ({
    id: `${group}-${id}`,
    kind: KINDS[group]!,
    name,
    blurb,
    part,
    design: { ...use(blank), id: `new-${year}-${group}-${id}`, createdAt: 0, updatedAt: 0 },
  }));
}

const newIn = <T extends Arriving>(list: T[], shelves: Shelves) =>
  list.filter((o) => o.year === shelves.year && isOut(o, shelves));
const top = (list: Amount[], shelves: Shelves) =>
  Math.max(0, ...newIn(list, shelves).map((a) => a.value));
const size = (gb: number) =>
  gb >= 1024 ? `${gb / 1024} TB` : gb < 1 ? `${gb * 1024} MB` : `${gb} GB`;

/** New things inside, a line for each kind that had any. */
export function insideNews(shelves: Shelves): { label: string; text: string }[] {
  const names = (list: Option[]) =>
    newIn(list, shelves)
      .map((o) => o.name)
      .join(', ');
  const [ram, storage] = [top(catalog.ram, shelves), top(catalog.storage, shelves)];
  const [cable, air] = [top(catalog.charge, shelves), top(catalog.wireless, shelves)];
  const both = (...parts: (string | false)[]) => parts.filter(Boolean).join(', ');
  return [
    { label: 'Chips', text: names(catalog.chips) },
    { label: 'Screens', text: names(catalog.panels) },
    { label: 'Radio', text: names(catalog.modems) },
    { label: 'Unlocking', text: names(choices.unlock) },
    { label: 'Cooling', text: names(catalog.coolings) },
    {
      label: 'Memory',
      text: both(ram > 0 && `${size(ram)} of memory`, storage > 0 && `${size(storage)} of storage`),
    },
    {
      label: 'Charging',
      text: both(cable > 0 && `${cable} W by cable`, air > 0 && `${air} W wireless`),
    },
  ].filter((line) => line.text !== '');
}
