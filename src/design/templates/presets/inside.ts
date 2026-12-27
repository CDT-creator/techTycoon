import { catalog, pick } from '../../catalog';
import { gigabytes, limits, measure, minutesToFill, typical } from '../../engineering';
import type { PhoneDesign } from '../../types';
import { template } from '../build';
import { largestBattery } from '../settle';
import { type Klass, klasses } from '../usual';
import { type Change, highest, type Idea, inYear, most, NAMES, newest, on } from './ideas';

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
  // Lucerna sells good graphics for a fair price from 2014. Before that it takes a dear chip.
  const fair = newest(
    chips.filter((c) => c.maker === 'Lucerna' && c.tier === 'mid'),
    year,
  );
  const { chip: best } = template(year, 'top').inside;
  const games =
    fair ??
    most(
      chips.filter((c) => c.id !== best),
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
            blurb:
              games.maker === 'Lucerna'
                ? `${games.name}: graphics first and everything else second. Warm, hungry and not cheap.`
                : `${games.name}: the best graphics below the top class. It wants a large battery beside it.`,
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

/** With a little to spare, for the batteries that lose a tenth in their first year. */
const TWO_DAYS = 2.2;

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
    middle: `What most phones of ${year} have. It fills up by morning, and few people ask for more.`,
    top: 'A larger battery that fills quickly. It takes more room and costs more.',
  };
  const fastest = highest(catalog.charge, year, 120);
  const minutes = Math.round(minutesToFill(usual.battery, fastest) / 5) * 5;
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
      // Twice as long as this phone lasts now would not do for a hungry one.
      change: (p) =>
        charged(
          (p.inside.battery * TWO_DAYS) / measure(p).days,
          middle.inside.charge,
          p.inside.wireless,
          true,
        )(p),
    },
    ...(minutes < 45
      ? [
          {
            id: 'quick',
            name: 'Coffee-break charging',
            blurb: `At ${fastest} W it is full in about ${minutes} minutes. The electronics take room, and the battery ages sooner.`,
            change: charged(usual.battery, fastest, d.inside.wireless, false),
          },
        ]
      : []),
  ];
}
