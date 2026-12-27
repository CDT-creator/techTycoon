import { catalog, type ChoiceGroup, choices } from '../../design/catalog';
import type { Lens, Material } from '../../design/catalog/types';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import { blankPhone } from './blank';

/** What phones were like, as a headline and a sentence. */
// prettier-ignore
export const eras: Record<number, { title: string; text: string }> = {
  2007: { title: 'Touch arrives', text: 'Small screens, thick bodies and one app at a time. Most people still type on keys.' },
  2008: { title: 'Dressed in leather', text: 'Leather backs make a phone look like a diary, and the first OLED screens show what black is.' },
  2009: { title: 'Fewer buttons', text: 'The screen takes over the front. You can charge without a cable, if you have all night.' },
  2010: { title: 'Glass on both sides', text: 'Screens get so sharp that the dots vanish. So does the back, if you drop it.' },
  2011: { title: 'Two brains', text: 'Chips gain a second core, and the phone replaces the camera in your drawer.' },
  2012: { title: 'Every size, every colour', text: 'Screens pass four inches, plastic goes bright and nobody agrees on what is too big.' },
  2013: { title: 'Unlocked by a finger', text: 'Codes give way to fingerprints, and a few phones survive the sink.' },
  2014: { title: 'Big is normal', text: 'Five inches stops being a joke. Some screens begin to bend at the sides.' },
  2015: { title: 'A plug that fits first time', text: 'Cables work either way up, and metal bodies reach ordinary prices.' },
  2016: { title: 'A second camera', text: 'One lens for the view, one for the zoom. Headphone sockets start to go.' },
  2017: { title: 'The border disappears', text: 'Screens stretch to the edges, the home button retires and your face is the key.' },
  2018: { title: 'Night turns to day', text: 'Cameras learn to see in the dark, and fingerprint readers hide under the glass.' },
  2019: { title: 'More lenses, one hole', text: 'Dear phones carry three cameras on the back. The one on the front moves into the screen.' },
  2020: { title: 'A 5G badge on every box', text: 'The networks get faster. Some boxes get thinner, because the charger has gone.' },
  2021: { title: 'Smooth everywhere', text: 'Screens refresh twice as often and nobody can go back. Some backs change colour at the press of a button.' },
  2022: { title: 'Cameras get serious', text: 'Sensors reach an inch across, and the bump grows to match.' },
  2023: { title: 'Lighter and quicker', text: 'Titanium trims the weight, and the fastest chargers need ten minutes.' },
  2024: { title: 'A button comes back', text: 'Camera keys return, and screens stay readable in full sun.' },
  2025: { title: 'Thin again', text: 'New batteries hold more in less space, so phones slim down. Their zooms do not.' },
  2026: { title: 'The state of the art', text: 'Satellite calls, two-nanometre chips and screens brighter than the window behind you.' },
};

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
        housing: several ? 'pill' : 'circle',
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

/** New things to see in a year: one of each kind first, then more of the same. */
export function arrivals(year: number): Arrival[] {
  const groups = new Map<string, (typeof seen)[number][]>();
  for (const o of seen)
    if (o.year === year) groups.set(o.group, [...(groups.get(o.group) ?? []), o]);
  const order = Array.from({ length: MOST }, (_, i) =>
    [...groups.values()].flatMap((g) => g[i] ?? []),
  ).flat();
  const blank = blankPhone(year);
  return order.slice(0, MOST).map(({ id, group, name, blurb, part, use }) => ({
    id: `${group}-${id}`,
    kind: KINDS[group]!,
    name,
    blurb,
    part,
    design: { ...use(blank), id: `new-${year}-${group}-${id}`, createdAt: 0, updatedAt: 0 },
  }));
}

const top = (list: { value: number; year: number }[], year: number) =>
  Math.max(0, ...list.filter((a) => a.year === year).map((a) => a.value));
const size = (gb: number) =>
  gb >= 1024 ? `${gb / 1024} TB` : gb < 1 ? `${gb * 1024} MB` : `${gb} GB`;

/** New things inside, a line for each kind that had any. */
export function insideNews(year: number): { label: string; text: string }[] {
  const names = (list: { name: string; year: number }[]) =>
    list
      .filter((o) => o.year === year)
      .map((o) => o.name)
      .join(', ');
  const [ram, storage] = [top(catalog.ram, year), top(catalog.storage, year)];
  const [cable, air] = [top(catalog.charge, year), top(catalog.wireless, year)];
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
