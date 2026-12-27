import { catalog, pick } from '../../catalog';
import { limits, typical } from '../../engineering';
import type { PhoneDesign } from '../../types';
import { template } from '../build';
import { largestBattery } from '../settle';
import { type Klass, klasses } from '../usual';
import {
  type Change,
  gigabytes,
  highest,
  type Idea,
  inYear,
  most,
  NAMES,
  newest,
  on,
} from './ideas';

/** Chip, memory, radio and cooling. */
export function core(d: PhoneDesign): Idea[] {
  const { year } = d;
  const build =
    (over: Partial<PhoneDesign['inside']>): Change =>
    (p) => ({ ...p, inside: { ...p.inside, ...over } });
  const classes = klasses.map((klass) => {
    const { chip, ram, storage, modem, cooling } = template(year, klass).inside;
    const { name, blurb } = pick(catalog.chips, chip);
    return {
      id: klass,
      name: NAMES[klass],
      blurb: `${name} with ${gigabytes(ram)} of memory. ${blurb}`,
      change: build({ chip, ram, storage, modem, cooling }),
    };
  });
  const middle = template(year, 'middle').inside;
  const chips = inYear(catalog.chips, year);
  const memory = (maxRam: number) => highest(catalog.ram, year, Math.min(maxRam, middle.ram));
  const cool = newest(
    chips.filter((c) => c.maker === 'Eastmere'),
    year,
  );
  // Lucerna sells good graphics for a fair price from 2014. Before that it takes a flagship chip.
  const fair = newest(
    chips.filter((c) => c.maker === 'Lucerna' && c.tier === 'mid'),
    year,
  );
  const dearest = pick(catalog.chips, template(year, 'top').inside.chip).cost;
  const games =
    fair ??
    most(
      chips.filter((c) => c.cost < dearest),
      (c) => c.graphics,
    );
  const library = highest(catalog.storage, year, middle.storage * 4);
  return [
    ...classes,
    ...(cool
      ? [
          {
            id: 'cool',
            name: 'Cool and calm',
            blurb: `${cool.name}: never hot, never hungry, never in a hurry. Large games are not its thing.`,
            change: build({
              chip: cool.id,
              ram: memory(cool.maxRam),
              storage: middle.storage,
              modem: middle.modem,
              cooling: middle.cooling,
            }),
          },
          {
            id: 'games',
            name: 'Made for games',
            blurb: `${games.name}: graphics first and everything else second. Warm, hungry and not cheap.`,
            change: build({
              chip: games.id,
              ram: memory(games.maxRam),
              storage: middle.storage,
              modem: middle.modem,
              cooling: year >= 2018 ? 'vapour' : year >= 2011 ? 'graphite' : 'foil',
            }),
          },
        ]
      : [
          {
            id: 'library',
            name: 'Pocket library',
            blurb: `Room for ${gigabytes(library)} of music and pictures, paid for with a slow network.`,
            change: build({ ...middle, storage: library, modem: '2g' }),
          },
        ]),
  ].map((idea) => ({ ...idea, change: keep(idea.change, ['battery', 'charge', 'wireless']) }));
}
/** Leaves some of the insides as they were, whatever a change says about them. */
const keep =
  (change: Change, keys: (keyof PhoneDesign['inside'])[]): Change =>
  (d) => {
    const kept = Object.fromEntries(keys.map((key) => [key, d.inside[key]]));
    const next = change(d);
    return { ...next, inside: { ...next.inside, ...kept } };
  };

/** Battery and charging. The battery gives way before the body does, except where a big one is the point. */
export function power(d: PhoneDesign): Idea[] {
  const { year } = d;
  const usual = typical(year);
  const middle = template(year, 'middle');
  const charged =
    (battery: number, charge: number, wireless: number, grow: boolean): Change =>
    (p) => {
      const passes = pick(catalog.backs, p.back.material).radio >= 0.5;
      const next = {
        ...p,
        inside: {
          ...p.inside,
          battery: on(battery, limits.battery),
          charge,
          wireless: passes ? wireless : 0,
        },
        details:
          p.details.port === 'none' ? { ...p.details, port: middle.details.port } : p.details,
      };
      if (grow) return next;
      const most = Math.max(largestBattery(next), limits.battery.min);
      return { ...next, inside: { ...next.inside, battery: Math.min(next.inside.battery, most) } };
    };
  const blurbs: Record<Klass, string> = {
    entry: 'A modest battery that fills slowly. It saves space, weight and a few dollars.',
    middle: `What most phones of ${year} have: a full day, and a full battery by morning.`,
    top: 'A larger battery that fills quickly. It takes more room and costs more.',
  };
  const fastest = highest(catalog.charge, year, 120);
  return [
    ...klasses.map((klass) => {
      const { battery, charge, wireless } = template(year, klass).inside;
      return {
        id: klass,
        name: NAMES[klass],
        blurb: blurbs[klass],
        change: charged(battery, charge, wireless, false),
      };
    }),
    {
      id: 'twoDays',
      name: 'Two-day battery',
      blurb: 'Leave the charger at home for the weekend. The phone gets thick and heavy.',
      change: charged(usual.battery * 1.6, middle.inside.charge, d.inside.wireless, true),
    },
    ...(fastest > usual.charge * 1.5
      ? [
          {
            id: 'quick',
            name: 'Coffee-break charging',
            blurb: `${fastest} W fills it while you wait. The electronics take room, and the battery ages sooner.`,
            change: charged(usual.battery, fastest, d.inside.wireless, false),
          },
        ]
      : []),
  ];
}
