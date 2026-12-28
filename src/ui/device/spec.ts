import { catalog, type ChoiceGroup, choices, pick } from '../../design/catalog';
import type { Lens } from '../../design/catalog/types';
import { type Arriving, isOut, type Shelves } from '../../design/days';
import { gigabytes } from '../../design/engineering';
import type { Hex, PhoneDesign } from '../../design/types';
import { measure as amountOf, money } from '../kit/format';
import { colourName, factsOf, figuresOf } from './phones';

/**
 * The specification sheet of a phone, in words. The product page prints it and
 * the comparison lines several of them up, so both always say the same.
 */
export type Units = 'metric' | 'imperial';

export interface SpecRow {
  id: string;
  label: string;
  value: string;
  /** Samples of the colours that `value` names. */
  colours?: Hex[];
  /** The number behind the words, when more or less of it is better. */
  amount?: number;
  better?: 'more' | 'less';
  /** The phone does without it. */
  absent?: boolean;
  /** So does every other phone of its year, because nobody sells one: not worth a word on a sheet. */
  unheard?: boolean;
  /** The headline of the group says all of it already. */
  told?: boolean;
}
export interface SpecGroup {
  id: 'screen' | 'body' | 'chip' | 'camera' | 'battery' | 'materials' | 'extras' | 'box' | 'cost';
  title: string;
  /** The figures people ask about first, to be set large. */
  headline: { value: string; label: string }[];
  rows: SpecRow[];
}

const NBSP = '\u00a0';
const NONE = 'None';

export const thousands = (n: number) => amountOf(n);
export const mm = (n: number, units: Units, digits = 1) =>
  units === 'metric'
    ? `${tidy(n, digits)}${NBSP}mm`
    : `${(n / 25.4).toFixed(digits ? 2 : 1)}${NBSP}in`;
export const grams = (n: number, units: Units) =>
  units === 'metric' ? `${Math.round(n)}${NBSP}g` : `${tidy(n / 28.35, 1)}${NBSP}oz`;
/** One or two places at most, and no zeros at the end. */
const tidy = (n: number, digits: number) => String(Number(n.toFixed(digits)));
/** Always with one decimal, as beside the phone in the lab, so the two never seem to differ. */
export const hours = (n: number) => amountOf(n, 0.1, 'hours');
export const toTenth = (n: number) => Math.round(n * 10) / 10;

/** Height, width and thickness: "149 × 71 × 8.1 mm". */
export function dimensions({ body }: PhoneDesign, units: Units): string {
  const sides = [body.height, body.width, body.thickness];
  return units === 'metric'
    ? `${sides.map((n) => tidy(n, 1)).join(' × ')}${NBSP}mm`
    : `${sides.map((n) => (n / 25.4).toFixed(2)).join(' × ')}${NBSP}in`;
}

const nameOf = (group: ChoiceGroup, id: string) => pick(choices[group], id).name;
const lower = (text: string) =>
  /^[A-Z][A-Z0-9]/.test(text) ? text : text[0]!.toLowerCase() + text.slice(1);

const has = (id: string, label: string, on: boolean, value = 'Yes'): SpecRow => ({
  id,
  label,
  value: on ? value : 'No',
  absent: !on,
});

/** The lens of one or more kinds that takes the best pictures. */
function lensRow(id: string, label: string, lenses: Lens[], ...types: Lens['type'][]): SpecRow {
  const found = lenses.filter((l) => types.includes(l.type)).sort((a, b) => b.quality - a.quality);
  return {
    id,
    label,
    value: found.map((l) => l.name).join(', ') || NONE,
    amount: found[0]?.quality ?? 0,
    better: 'more',
    absent: !found.length,
  };
}

const lensesOf = (...types: Lens['type'][]) => catalog.lenses.filter((l) => types.includes(l.type));
/** What a phone could have where a row says it goes without. The rest was always there. */
const COULD_HAVE: Record<string, readonly Arriving[]> = {
  cutout: choices.cutout.filter((o) => o.id !== 'none'),
  ultrawide: lensesOf('ultrawide'),
  zoom: lensesOf('tele', 'periscope'),
  others: lensesOf('macro', 'mono', 'depth'),
  wireless: catalog.wireless.filter((a) => a.value > 0),
  water: choices.water.filter((o) => o.id !== 'none'),
};
/** Whether nobody had it by then, so that nobody misses it. */
const isUnheard = (id: string, shelves: Shelves) =>
  id in COULD_HAVE && !COULD_HAVE[id]!.some((o) => isOut(o, shelves));
/** Marks what a phone goes without because nobody had it. */
const unheardIn = (shelves: Shelves, groups: SpecGroup[]): SpecGroup[] =>
  groups.map((g) => ({
    ...g,
    rows: g.rows.map((r) => (r.absent && isUnheard(r.id, shelves) ? { ...r, unheard: true } : r)),
  }));

/** What a material looks like: "Frosted glass, matte". */
const made = (name: string, finish: string) => `${name}, ${nameOf('finish', finish).toLowerCase()}`;

export function specSheet(d: PhoneDesign, units: Units = 'metric'): SpecGroup[] {
  const f = factsOf(d);
  const { cost, weight, heat } = figuresOf(d);
  const { inside, display, details, camera, front, brand, box } = d;
  const { screen, chip, panel, lenses, selfie } = f;
  const across = f.resolution.across;
  const along = Math.round((across * screen.height) / screen.width / 2) * 2;
  const curved = display.curve > 0.02;
  const inches = `${screen.diagonal.toFixed(1)}${NBSP}inch`;
  const patterned = d.back.pattern !== 'solid';

  return unheardIn(d, [
    {
      id: 'screen',
      title: 'Screen',
      headline: [
        { value: inches, label: 'corner to corner' },
        { value: `${display.refresh}${NBSP}Hz`, label: 'refresh rate' },
        { value: String(Math.round(screen.ppi)), label: 'pixels per inch' },
      ],
      rows: [
        {
          id: 'diagonal',
          label: 'Size',
          value: `${inches}, filling ${Math.round(screen.front * 100)}% of the front`,
          amount: Number(screen.diagonal.toFixed(1)),
          better: 'more',
        },
        {
          id: 'panel',
          label: 'Type',
          value: curved ? `${panel.name}, curved at the sides` : panel.name,
        },
        {
          id: 'sharpness',
          label: 'Sharpness',
          value: `${thousands(along)} × ${thousands(across)} pixels, ${Math.round(screen.ppi)} per inch`,
          amount: Math.round(screen.ppi),
          better: 'more',
        },
        {
          id: 'refresh',
          told: true,
          label: 'Refresh rate',
          value: `${display.refresh}${NBSP}Hz`,
          amount: display.refresh,
          better: 'more',
        },
        {
          id: 'brightness',
          label: 'Brightness',
          value: `${thousands(display.brightness)}${NBSP}nits`,
          amount: display.brightness,
          better: 'more',
        },
        {
          id: 'glass',
          label: 'Cover',
          value: f.glass.name,
        },
        {
          id: 'cutout',
          label: 'Camera cutout',
          value: nameOf('cutout', display.cutout),
          absent: display.cutout === 'none' && isUnheard('cutout', d),
        },
      ],
    },
    {
      id: 'body',
      title: 'Size and weight',
      headline: [
        { value: mm(d.body.thickness, units), label: 'thick' },
        { value: grams(weight, units), label: 'in the hand' },
      ],
      rows: [
        { id: 'dimensions', label: 'Height, width, depth', value: dimensions(d, units) },
        {
          id: 'thickness',
          told: true,
          label: 'Thickness',
          value: mm(d.body.thickness, units),
          amount: d.body.thickness,
          better: 'less',
        },
        {
          id: 'bump',
          label: 'Camera bump',
          value: camera.bump > 0.05 ? mm(camera.bump, units) : 'None, it lies flat',
          amount: camera.bump,
          better: 'less',
        },
        {
          id: 'weight',
          told: true,
          label: 'Weight',
          value: grams(weight, units),
          amount: weight,
          better: 'less',
        },
        { id: 'edges', label: 'Edges', value: nameOf('profile', d.body.profile) },
      ],
    },
    {
      id: 'chip',
      title: 'Chip and memory',
      headline: [
        { value: chip.name, label: `made by ${chip.maker}` },
        { value: gigabytes(inside.ram), label: 'memory' },
        { value: gigabytes(inside.storage), label: 'storage' },
      ],
      rows: [
        {
          id: 'chip',
          label: 'Chip',
          value: `${chip.maker} ${chip.name}`,
          amount: 0.6 * chip.single + 0.4 * chip.multi,
          better: 'more',
        },
        {
          id: 'cores',
          label: 'Inside the chip',
          value: `${chip.cores} ${chip.cores === 1 ? 'core' : 'cores'} at ${chip.clock}${NBSP}GHz, ${chip.node}${NBSP}nm`,
        },
        {
          id: 'ram',
          told: true,
          label: 'Memory',
          value: gigabytes(inside.ram),
          amount: inside.ram,
          better: 'more',
        },
        {
          id: 'storage',
          told: true,
          label: 'Storage',
          value: gigabytes(inside.storage),
          amount: inside.storage,
          better: 'more',
        },
        {
          id: 'cooling',
          label: 'Cooling',
          value: f.cooling.name,
          absent: inside.cooling === 'none',
        },
        {
          id: 'held',
          label: 'Speed kept when hot',
          value: `${Math.round(heat.held * 100)}%`,
          amount: Math.round(heat.held * 100),
          better: 'more',
        },
      ],
    },
    {
      id: 'camera',
      title: 'Cameras',
      headline: [
        { value: `${tidy(lenses[0]!.megapixels, 1)}${NBSP}MP`, label: 'main camera' },
        { value: String(lenses.length), label: lenses.length === 1 ? 'lens' : 'lenses' },
        ...(zoomOf(lenses) > 1 ? [{ value: `${zoomOf(lenses)}×`, label: 'optical zoom' }] : []),
      ],
      rows: [
        lensRow('main', 'Main camera', lenses, 'wide'),
        lensRow('ultrawide', 'Ultrawide', lenses, 'ultrawide'),
        lensRow('zoom', 'Zoom', lenses, 'tele', 'periscope'),
        lensRow('others', 'Helper lens', lenses, 'macro', 'mono', 'depth'),
        {
          id: 'selfie',
          label: 'Front camera',
          value: selfie.megapixels ? selfie.name : NONE,
          amount: selfie.quality,
          better: 'more',
          absent: !selfie.megapixels,
        },
        {
          id: 'flash',
          label: 'Flash',
          value: camera.flash === 'none' ? NONE : nameOf('flash', camera.flash),
          absent: camera.flash === 'none',
        },
      ],
    },
    {
      id: 'battery',
      title: 'Battery and charging',
      headline: [
        { value: hours(f.hours), label: 'of mixed use' },
        ...(inside.charge ? [{ value: `${inside.charge}${NBSP}W`, label: 'by cable' }] : []),
        ...(inside.wireless
          ? [{ value: `${inside.wireless}${NBSP}W`, label: 'without a cable' }]
          : []),
      ],
      rows: [
        {
          id: 'hours',
          told: true,
          label: 'Lasts',
          value: `${hours(f.hours)} of mixed use`,
          amount: toTenth(f.hours),
          better: 'more',
        },
        {
          id: 'capacity',
          label: 'Battery',
          value: `${thousands(f.battery)}${NBSP}mAh`,
          amount: f.battery,
          better: 'more',
        },
        {
          id: 'charge',
          told: inside.charge > 0,
          label: 'Charging by cable',
          value: inside.charge ? `${inside.charge}${NBSP}W` : 'No',
          amount: inside.charge,
          better: 'more',
          absent: !inside.charge,
        },
        {
          id: 'wireless',
          told: inside.wireless > 0,
          label: 'Charging without a cable',
          value: inside.wireless ? `${inside.wireless}${NBSP}W` : 'No',
          amount: inside.wireless,
          better: 'more',
          absent: !inside.wireless,
        },
        {
          id: 'port',
          label: 'Socket',
          value: nameOf('port', details.port),
          absent: details.port === 'none',
        },
      ],
    },
    {
      id: 'materials',
      title: 'Materials and colours',
      headline: [],
      rows: [
        { id: 'back', label: 'Back', value: made(f.back.name, d.back.finish) },
        {
          id: 'backColour',
          told: true,
          label: 'Back colour',
          value: [
            colourName(d.back.colour),
            ...(patterned
              ? [
                  colourName(d.back.colour2).toLowerCase(),
                  nameOf('pattern', d.back.pattern).toLowerCase(),
                ]
              : []),
          ].join(', '),
          colours: patterned ? [d.back.colour, d.back.colour2] : [d.back.colour],
        },
        { id: 'frame', label: 'Frame', value: made(f.frame.name, d.frame.finish) },
        {
          id: 'frameColour',
          told: true,
          label: 'Frame colour',
          value: colourName(d.frame.colour),
          colours: [d.frame.colour],
        },
        {
          id: 'water',
          label: 'Water protection',
          value: nameOf('water', inside.water),
          amount: ['none', 'splash', 'ip67', 'ip68'].indexOf(inside.water),
          better: 'more',
          absent: inside.water === 'none',
        },
        {
          id: 'logo',
          label: 'Logo',
          value:
            brand.place === 'none'
              ? NONE
              : `${nameOf('logoFinish', brand.finish)}, ${nameOf('logoPlace', brand.place).toLowerCase()}`,
          colours: brand.place === 'none' ? undefined : [brand.colour],
          absent: brand.place === 'none',
        },
      ],
    },
    {
      id: 'extras',
      title: 'Sound, unlocking and connections',
      headline: [],
      rows: [
        { id: 'unlock', label: 'Unlocks with', value: nameOf('unlock', inside.unlock) },
        { id: 'speakers', label: 'Speakers', value: nameOf('speakers', inside.speakers) },
        {
          id: 'haptics',
          label: 'Vibration',
          value: nameOf('haptics', inside.haptics),
          absent: inside.haptics === 'none',
        },
        {
          id: 'modem',
          label: 'Network',
          value: f.modem.name,
          amount: f.modem.generation,
          better: 'more',
        },
        {
          id: 'button',
          label: 'Front button',
          value: nameOf('frontButton', front.button),
          absent: front.button === 'none',
        },
        {
          id: 'sideKey',
          label: 'Extra side keys',
          value: details.sideKey === 'none' ? NONE : nameOf('sideKey', details.sideKey),
          absent: details.sideKey === 'none',
        },
        has('headphone', 'Headphone socket', details.headphone),
        has('nfc', 'Paying in shops', inside.nfc),
        has('infrared', 'Remote control', inside.infrared),
        has('stylus', 'Stylus', details.stylus),
        has('sim', 'SIM tray', details.simTray),
        has('card', 'Memory card slot', details.cardSlot),
        has('openBack', 'Back that comes off', details.openBack),
        has('fmRadio', 'FM radio', inside.fmRadio),
      ],
    },
    {
      id: 'box',
      title: 'In the box',
      headline: [],
      rows: [
        {
          id: 'boxStyle',
          label: 'Box',
          value: `${nameOf('boxStyle', box.style)}, ${lower(pick(catalog.stocks, box.stock).name)}`,
          colours: [box.colour, box.accent],
        },
        {
          id: 'contents',
          label: 'Contents',
          value: [
            'Phone',
            ...box.contents.map((id) => lower(pick(catalog.boxItems, id).name)),
          ].join(', '),
          amount: box.contents.length,
          better: 'more',
        },
      ],
    },
    {
      id: 'cost',
      title: 'Cost',
      headline: [],
      rows: [
        {
          id: 'cost',
          label: 'Cost to make',
          value: money(cost.total),
          amount: cost.total,
          better: 'less',
        },
      ],
    },
  ]);
}

/** The colours a phone is made in, and the parts that wear each. */
export function paletteOf(d: PhoneDesign): { hex: Hex; name: string; parts: string }[] {
  const { back, frame, details, camera, brand } = d;
  const parts: [part: string, colour: Hex | false][] = [
    ['back', back.colour],
    ['pattern', back.pattern !== 'solid' && back.colour2],
    ['frame', frame.colour],
    ['keys', details.keyColour],
    ['camera', camera.housing !== 'none' && camera.colour],
    ['lens rings', camera.ring],
    ['logo', brand.place !== 'none' && brand.colour],
  ];
  const worn = new Map<Hex, string[]>();
  for (const [part, colour] of parts)
    if (colour) worn.set(colour, [...(worn.get(colour) ?? []), part]);
  return [...worn].map(([hex, on]) => ({
    hex,
    name: colourName(hex),
    parts: capital(on.join(', ')),
  }));
}
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

const zoomOf = (lenses: Lens[]) => Math.max(...lenses.map((l) => l.zoom));

// ----------------------------------------------------------------- side by side

export interface CompareCell {
  value: string;
  colours?: Hex[];
  best: boolean;
}
export interface CompareRow {
  id: string;
  label: string;
  /** One cell for each phone, in order. */
  cells: CompareCell[];
  /** Every phone says the same. */
  same: boolean;
  /** No phone has it. */
  absent: boolean;
}
export interface CompareGroup {
  id: SpecGroup['id'];
  title: string;
  rows: CompareRow[];
}

/** Several sheets lined up, with the better figures marked. */
export function lineUp(sheets: SpecGroup[][]): CompareGroup[] {
  return sheets[0]!.map((group, g) => ({
    id: group.id,
    title: group.title,
    rows: group.rows.map((row, r) => {
      const cells = sheets.map((sheet) => sheet[g]!.rows[r]!);
      const best = leaders(
        cells.map((c) => c.amount),
        row.better,
      );
      return {
        id: row.id,
        label: row.label,
        cells: cells.map(({ value, colours }, i) => ({ value, colours, best: best.includes(i) })),
        same: cells.every((c) => c.value === row.value),
        absent: cells.every((c) => c.absent),
      };
    }),
  }));
}

/** Which figures lead. Nobody does when they are all alike. */
export function leaders(
  amounts: (number | undefined)[],
  better: 'more' | 'less' | undefined,
): number[] {
  if (!better || amounts.some((n) => n === undefined)) return [];
  const list = amounts as number[];
  const top = better === 'more' ? Math.max(...list) : Math.min(...list);
  const ahead = list.flatMap((n, i) => (n === top ? [i] : []));
  return ahead.length === list.length ? [] : ahead;
}
