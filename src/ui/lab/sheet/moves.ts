import { catalog, choices, pick } from '../../../design/catalog';
import type { Amount, Cooling } from '../../../design/catalog/types';
import { type Facts, gigabytes, limits } from '../../../design/engineering';
import type { StationId } from '../../../design/stations';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { remake } from '../../design/paint';
import { patch } from '../../design/panel';
import type { unitsFor } from '../../design/units';
import { inline, withArticle } from '../../design/words';
import { measure } from '../../kit';

/** Changes worth trying on a phone: the neighbours of every choice it has made. */
export type MoveKind =
  | 'battery'
  | 'refresh'
  | 'resolution'
  | 'brightness'
  | 'panel'
  | 'glass'
  | 'chip'
  | 'cooling'
  | 'ram'
  | 'storage'
  | 'modem'
  | 'frame'
  | 'back'
  | 'lens'
  | 'lenses'
  | 'bump'
  | 'thickness'
  | 'width'
  | 'corners'
  | 'socket'
  | 'charge'
  | 'wireless'
  | 'water'
  | 'unlock'
  | 'speakers'
  | 'card'
  | 'openBack'
  | 'radio'
  | 'flash'
  | 'support';

export interface Move {
  kind: MoveKind;
  /** The start of a sentence: "A graphite sheet". */
  what: string;
  station: StationId;
  apply(d: PhoneDesign): PhoneDesign;
}
type Units = ReturnType<typeof unitsFor>;
type Maker = (d: PhoneDesign, f: Facts, u: Units) => Omit<Move, 'kind' | 'station'>[];

/** Nobody wants to be told to fit a part from ten years ago. */
const CURRENT = 7;
const current = <T extends { id: string; year: number }>(list: T[], year: number, inUse: string) =>
  list.filter((o) => o.year <= year && o.year > year - CURRENT && o.id !== inUse);

/** One step down and one step up on a ladder, as far as the year goes. */
function steps(list: Amount[], value: number, year: number, most = Infinity): number[] {
  const open = list
    .filter((a) => a.year <= year && a.value > 0 && a.value <= most)
    .map((a) => a.value)
    .sort((a, b) => a - b);
  return [open.findLast((v) => v < value), open.find((v) => v > value)].filter(
    (v) => v !== undefined,
  );
}
const to = (value: number, { min, max, step }: { min: number; max: number; step: number }) =>
  Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2));

type Inside = PhoneDesign['inside'];
type Flash = PhoneDesign['camera']['flash'];
const FLASHES: Record<Exclude<Flash, 'none'>, string> = {
  single: 'A flash',
  xenon: 'A xenon flash',
  dual: 'A two-tone flash',
  ring: 'A ring light',
};
/** What it means to change to each member of a small family. */
const FEATURES: { [K in 'water' | 'unlock' | 'speakers']: Record<Inside[K], string> } = {
  water: {
    none: 'Doing without water seals',
    splash: 'Making it splashproof',
    ip67: 'Making it waterproof to IP67',
    ip68: 'Making it waterproof to IP68',
  },
  unlock: {
    pin: 'Opening it with a code only',
    home: 'A fingerprint reader in the home button',
    rear: 'A fingerprint reader on the back',
    side: 'A fingerprint reader in the power key',
    underScreen: 'A fingerprint reader under the screen',
    face: 'A face scan',
    faceAndUnder: 'A face scan with a fingerprint reader',
  },
  speakers: {
    mono: 'A single speaker',
    loud: 'A loud ringer',
    stereo: 'A pair of speakers',
    quad: 'Four speakers',
  },
};
const feature =
  (group: keyof typeof FEATURES): Maker =>
  ({ inside, year }) =>
    choices[group]
      .filter((o) => o.year <= year && o.id !== inside[group])
      .map((o) => ({
        what: (FEATURES[group] as Record<string, string>)[o.id]!,
        apply: patch('inside', { [group]: o.id }),
      }));

/** "A heat pipe", but just "graphene film". */
const cooler = ({ id, name }: Cooling) =>
  ['foil', 'graphiteStack', 'graphene'].includes(id) ? name : capital(withArticle(inline(name)));

const makers: Record<MoveKind, [StationId, Maker]> = {
  battery: [
    'power',
    ({ inside }, f) => {
      const room = Math.floor(f.batteryRoom / 50) * 50 - 50;
      const sizes = [0.8, 0.9, 1.15, 1.3].map((by) => to(inside.battery * by, limits.battery));
      return [...new Set([...sizes, to(room, limits.battery)])]
        .filter((size) => size !== inside.battery)
        .map((battery) => ({
          what: `A ${measure(battery, 1, 'mAh')} battery`,
          apply: patch('inside', { battery }),
        }));
    },
  ],
  refresh: [
    'display',
    ({ display, year }, { panel }) =>
      steps(catalog.refresh, display.refresh, year, panel.maxRefresh).map((refresh) => ({
        what: `Running the screen at ${measure(refresh, 1, 'Hz')}`,
        apply: patch('display', { refresh }),
      })),
  ],
  resolution: [
    'display',
    ({ display, year }, { resolution }) =>
      current(catalog.resolutions, year, display.resolution)
        .filter((r) => r.across < resolution.across * 1.6 && r.across > resolution.across * 0.5)
        .map((r) => ({
          what: `A screen with ${measure(r.across)} lines`,
          apply: patch('display', { resolution: r.id }),
        })),
  ],
  brightness: [
    'display',
    ({ display }, { panel }) =>
      [display.brightness * 0.7, display.brightness * 1.4]
        .map((n) => to(Math.min(n, panel.maxBrightness), limits.brightness))
        .filter((n) => n !== display.brightness)
        .map((brightness) => ({
          what: `A limit of ${measure(brightness, 1, 'nits')}`,
          apply: patch('display', { brightness }),
        })),
  ],
  panel: [
    'display',
    ({ display, year }) =>
      current(catalog.panels, year, display.panel).map((p) => ({
        what: `${capital(withArticle(inline(p.name)))} screen`,
        apply: patch('display', {
          panel: p.id,
          refresh: Math.min(display.refresh, p.maxRefresh),
          brightness: Math.min(display.brightness, p.maxBrightness),
        }),
      })),
  ],
  glass: [
    'display',
    ({ display, year }) =>
      current(catalog.glasses, year, display.glass).map((g) => ({
        what: `${g.name} over the screen`,
        apply: patch('display', { glass: g.id }),
      })),
  ],
  chip: [
    'core',
    ({ inside, year }) =>
      current(catalog.chips, year, inside.chip)
        .filter((c) => c.year > year - 4)
        .map((c) => ({
          what: `The ${c.maker} ${c.name}`,
          apply: patch('inside', { chip: c.id, ram: Math.min(inside.ram, c.maxRam) }),
        })),
  ],
  cooling: [
    'core',
    ({ inside, year }, { cooling }) =>
      catalog.coolings
        .filter((c) => c.year <= year && c.id !== inside.cooling)
        .map((c) => ({
          what:
            c.id === 'none'
              ? `Leaving out the ${inline(cooling.name)}`
              : `${cooler(c)}${cooling.id === 'none' ? '' : ` instead of the ${inline(cooling.name)}`}`,
          apply: patch('inside', { cooling: c.id }),
        })),
  ],
  ram: [
    'core',
    ({ inside, year }, { chip }) =>
      steps(catalog.ram, inside.ram, year, chip.maxRam).map((ram) => ({
        what: `${gigabytes(ram)} of memory`,
        apply: patch('inside', { ram }),
      })),
  ],
  storage: [
    'core',
    ({ inside, year }) =>
      steps(catalog.storage, inside.storage, year).map((storage) => ({
        what: `${gigabytes(storage)} of storage`,
        apply: patch('inside', { storage }),
      })),
  ],
  modem: [
    'core',
    ({ inside, year }) =>
      current(catalog.modems, year, inside.modem).map((m) => ({
        what: `The ${m.name} radio`,
        apply: patch('inside', { modem: m.id }),
      })),
  ],
  frame: [
    'materials',
    ({ frame, year }) =>
      current(catalog.frames, year + CURRENT, frame.material)
        .filter((m) => m.year <= year)
        .map((m) => ({
          what: `${capital(withArticle(inline(m.name)))} frame`,
          apply: remake('frame', m.id),
        })),
  ],
  back: [
    'materials',
    ({ back, year }) =>
      catalog.backs
        .filter((m) => m.year <= year && m.id !== back.material)
        .map((m) => ({
          what: `${capital(withArticle(inline(m.name)))} back`,
          apply: remake('back', m.id),
        })),
  ],
  lens: [
    'optics',
    ({ camera, year }) => {
      const at = camera.lenses.findIndex((id) => pick(catalog.lenses, id).type === 'wide');
      const wides = catalog.lenses.filter((l) => l.type === 'wide');
      return current(wides, year, camera.lenses[at] ?? '').map((l) => ({
        what: `The ${l.name} as main camera`,
        apply: patch('camera', {
          lenses: at < 0 ? [l.id, ...camera.lenses.slice(1)] : camera.lenses.with(at, l.id),
        }),
      }));
    },
  ],
  lenses: [
    'optics',
    ({ camera }) =>
      camera.lenses.length < 2
        ? []
        : camera.lenses.slice(1).map((id, i) => ({
            what: `Leaving out the ${inline(pick(catalog.lenses, id).name)}`,
            apply: patch('camera', {
              lenses: camera.lenses.toSpliced(i + 1, 1),
              ...(camera.lenses.length === 2 ? { arrangement: 'single' as const } : {}),
            }),
          })),
  ],
  bump: [
    'optics',
    ({ camera, body }, { lensReach }, u) => {
      const bump = to(Math.max(camera.bump + 0.5, lensReach - body.thickness + 0.8), limits.bump);
      // Taller than this rocks on a table, so only a lens that does not fit is worth it.
      return bump > camera.bump && (bump < 4 || lensReach > body.thickness + camera.bump)
        ? [{ what: `A camera bump of ${u.thick(bump)}`, apply: patch('camera', { bump }) }]
        : [];
    },
  ],
  thickness: [
    'drawing',
    ({ body }, { needs }, u) => {
      const least = Math.ceil(Math.max(...Object.values(needs)) * 10 - 1e-6) / 10;
      return [...new Set([least, body.thickness + 0.4, body.thickness + 0.8])]
        .map((t) => to(t, limits.thickness))
        .filter((t) => t !== body.thickness)
        .map((thickness) => ({
          what:
            thickness === least && least < body.thickness
              ? 'A body as thin as its parts allow'
              : `A body ${u.thick(thickness)} thick`,
          apply: patch('body', { thickness }),
        }));
    },
  ],
  width: [
    'drawing',
    ({ body }, _, u) =>
      [-3, 2, 3].map((by) => {
        const width = to(body.width + by, limits.width);
        const height = to(body.height + by * 2, limits.height);
        return {
          what: `A body ${u.length(width)} wide and ${u.length(height)} tall`,
          apply: patch('body', { width, height }),
        };
      }),
  ],
  corners: [
    'drawing',
    ({ body }, _, u) =>
      body.radius < 9
        ? [{ what: `Corners rounded to ${u.length(10)}`, apply: patch('body', { radius: 10 }) }]
        : [],
  ],
  socket: [
    'features',
    ({ details }) =>
      details.headphone
        ? [
            {
              what: 'Leaving out the headphone socket',
              apply: patch('details', { headphone: false }),
            },
          ]
        : [],
  ],
  charge: [
    'power',
    ({ inside, details, year }) =>
      details.port === 'none'
        ? []
        : steps(catalog.charge, inside.charge, year).map((charge) => ({
            what: `Charging at ${measure(charge, 0.1, 'W').replace('.0', '')}`,
            apply: patch('inside', { charge }),
          })),
  ],
  wireless: [
    'power',
    ({ inside, details }) =>
      inside.wireless && details.port !== 'none'
        ? [{ what: 'Leaving out wireless charging', apply: patch('inside', { wireless: 0 }) }]
        : [],
  ],
  water: ['features', feature('water')],
  unlock: ['features', feature('unlock')],
  speakers: ['features', feature('speakers')],
  card: [
    'core',
    ({ details }) =>
      details.cardSlot
        ? []
        : [{ what: 'A memory card slot', apply: patch('details', { cardSlot: true }) }],
  ],
  openBack: [
    'power',
    ({ details }) =>
      details.openBack
        ? []
        : [{ what: 'A back that comes off', apply: patch('details', { openBack: true }) }],
  ],
  radio: [
    'features',
    ({ details, inside }) =>
      inside.fmRadio || !details.headphone
        ? []
        : [{ what: 'An FM radio', apply: patch('inside', { fmRadio: true }) }],
  ],
  flash: [
    'optics',
    ({ camera, year }) =>
      choices.flash
        .filter((o) => o.year <= year && o.id !== 'none' && o.id !== camera.flash)
        .map((o) => ({
          what: FLASHES[o.id as Exclude<Flash, 'none'>],
          apply: patch('camera', { flash: o.id as Flash }),
        })),
  ],
  support: [
    'software',
    ({ software }) =>
      software.support < 4
        ? [
            {
              what: `A promise of ${software.support + 1} years of updates`,
              apply: patch('software', { support: software.support + 1 }),
            },
          ]
        : [],
  ],
};

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
export const moveKinds = Object.keys(makers) as MoveKind[];

/** Every move of some kinds that this phone could make in its year. */
export function movesOf(d: PhoneDesign, kinds: readonly MoveKind[], units: Units): Move[] {
  const facts = factsOf(d);
  return kinds.flatMap((kind) => {
    const [station, make] = makers[kind];
    return make(d, facts, units).map((move) => ({ ...move, kind, station }));
  });
}
