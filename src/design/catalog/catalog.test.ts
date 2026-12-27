import { describe, expect, it } from 'vitest';
import { newPhone } from '../defaults';
import { catalog, type ChoiceGroup, choices, pick, priceIn, pricedIn, shortageOf } from './index';
import { falls, type Priced } from './prices';
import type { Amount, Lens, Material, Option } from './types';

const FIRST = 2007;
const LAST = 2026;
const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const HEX = /^#[0-9a-f]{6}$/;

const { chips, panels, resolutions, glasses, lenses, selfies, frames, backs } = catalog;
const { coolings, modems, stocks, boxItems, colours, backdrops, logos } = catalog;
const parts: Record<string, Option[]> = {
  chips,
  panels,
  resolutions,
  glasses,
  lenses,
  selfies,
  frames,
  backs,
  coolings,
  modems,
  stocks,
  boxItems,
};
const ladders: Record<string, Amount[]> = {
  ram: catalog.ram,
  storage: catalog.storage,
  refresh: catalog.refresh,
  charge: catalog.charge,
  wireless: catalog.wireless,
};
const groups = Object.entries(choices) as [ChoiceGroup, Option[]][];
const options = [...Object.entries(parts), ...groups];

const by = <T extends { year: number }>(list: T[], year: number) =>
  list.filter((o) => o.year <= year);
const unique = (list: unknown[]) => expect(new Set(list).size).toBe(list.length);
const top = (list: number[]) => Math.max(...list);

describe('every option', () => {
  it.each(options)('%s: ids are unique, and the first works from the start', (_, list) => {
    unique(list.map((o) => o.id));
    unique(list.map((o) => o.name));
    expect(list[0]!.year).toBe(FIRST);
  });

  it.each(options)('%s: has a plain blurb, a year in range and a sane cost', (_, list) => {
    for (const o of list) {
      expect(o.blurb, o.id).toMatch(/^[A-Z0-9][^\p{Extended_Pictographic}]+\.$/u);
      expect(o.blurb.length, o.id).toBeLessThanOrEqual(110);
      expect(Number.isInteger(o.year), o.id).toBe(true);
      expect(o.year, o.id).toBeGreaterThanOrEqual(FIRST);
      expect(o.year, o.id).toBeLessThanOrEqual(LAST);
      expect(o.cost, o.id).toBeGreaterThanOrEqual(0);
      expect(o.cost, o.id).toBeLessThan(160);
    }
  });

  it.each(Object.entries(ladders))('%s: climbs, and larger amounts cost more', (_, list) => {
    list.slice(1).forEach((step, i) => {
      expect(step.value).toBeGreaterThan(list[i]!.value);
      expect(step.cost).toBeGreaterThan(list[i]!.cost);
    });
  });
});

describe('the default phone', () => {
  const d = newPhone();
  const at = <T extends Option>(list: T[], id: string): T => {
    const found = pick(list, id);
    expect(found.id).toBe(id);
    expect(found.year).toBeLessThanOrEqual(d.year);
    return found;
  };

  it('uses parts that exist and fit together', () => {
    const panel = at(panels, d.display.panel);
    expect(panel.maxRefresh).toBeGreaterThanOrEqual(d.display.refresh);
    expect(panel.maxBrightness).toBeGreaterThanOrEqual(d.display.brightness);
    expect(panel.flexible).toBe(true); // needed by the reader under the screen
    expect(at(chips, d.inside.chip).maxRam).toBeGreaterThanOrEqual(d.inside.ram);
    expect(at(frames, d.frame.material).finishes).toContain(d.frame.finish);
    expect(at(backs, d.back.material).finishes).toContain(d.back.finish);
    at(resolutions, d.display.resolution);
    at(glasses, d.display.glass);
    at(selfies, d.front.selfie);
    at(coolings, d.inside.cooling);
    at(modems, d.inside.modem);
    at(stocks, d.box.stock);
    d.camera.lenses.forEach((id) => at(lenses, id));
    d.box.contents.forEach((id) => at(boxItems, id));
  });

  it('uses amounts on the ladders', () => {
    const { ram, storage, charge, wireless } = d.inside;
    const used = { ram, storage, charge, wireless, refresh: d.display.refresh };
    for (const [name, value] of Object.entries(used))
      expect(
        ladders[name]!.map((a) => a.value),
        name,
      ).toContain(value);
  });

  it('uses choices that exist', () => {
    const { body, frame, back, display, front, camera, details, inside, brand, box } = d;
    const used: Record<ChoiceGroup, string> = {
      profile: body.profile,
      finish: frame.finish,
      pattern: back.pattern,
      cutout: display.cutout,
      frontButton: front.button,
      arrangement: camera.arrangement,
      housing: camera.housing,
      cameraPlace: camera.place,
      flash: camera.flash,
      port: details.port,
      grille: details.grille,
      sideKey: details.sideKey,
      unlock: inside.unlock,
      speakers: inside.speakers,
      haptics: inside.haptics,
      water: inside.water,
      logoPlace: brand.place,
      logoFinish: brand.finish,
      wallpaper: display.wallpaper,
      boxStyle: box.style,
      boxArt: box.art,
      boxPattern: box.pattern,
      boxPrint: box.print,
      tray: box.tray,
      seal: box.seal,
    };
    for (const [group, id] of Object.entries(used)) at(choices[group as ChoiceGroup], id);
    expect(Object.keys(choices).sort()).toEqual(Object.keys(used).sort());
  });

  it('shows its main colours in the menus', () => {
    const names = colours.map((c) => c.hex);
    for (const hex of [d.frame.colour, d.back.colour, d.box.colour, d.box.accent, d.box.inside])
      expect(names).toContain(hex);
    expect(backdrops.map((c) => c.hex)).toContain(d.backdrop);
  });

  it('falls back to the first option for an unknown id', () => {
    expect(pick(chips, 'gone')).toBe(chips[0]);
  });
});

describe('every year', () => {
  const least: Record<string, number> = {
    chips: 3,
    panels: 3,
    resolutions: 3,
    glasses: 3,
    lenses: 3,
    selfies: 2,
    frames: 5,
    backs: 5,
    coolings: 2,
    modems: 2,
    stocks: 4,
    boxItems: 8,
    ram: 2,
    storage: 4,
    refresh: 1,
    charge: 2,
    wireless: 1,
  };

  it.each(years)('%i has enough to choose from', (year) => {
    for (const [name, list] of Object.entries({ ...parts, ...ladders }))
      expect(by<{ year: number }>(list, year).length, name).toBeGreaterThanOrEqual(least[name]!);
    for (const [name, list] of groups) expect(by(list, year).length, name).toBeGreaterThan(0);
  });

  it.each(years)('%i has a recent chip in each price class', (year) => {
    for (const tier of ['budget', 'mid', 'flagship'])
      expect(
        chips.some((c) => c.tier === tier && c.year <= year && c.year > year - 3),
        tier,
      ).toBe(true);
  });

  it.each(years)('%i has a cheap and a good main camera', (year) => {
    const recent = by(lenses, year).filter((l) => l.type === 'wide' && l.year > year - 6);
    const cheap = recent.reduce((a, b) => (b.cost < a.cost ? b : a));
    const good = recent.reduce((a, b) => (b.quality > a.quality ? b : a));
    expect(good.quality).toBeGreaterThan(cheap.quality * 1.5);
    expect(good.cost).toBeGreaterThan(cheap.cost * 1.5);
  });

  it('never offers something before the part it depends on', () => {
    const flexible = Math.min(...panels.filter((p) => p.flexible).map((p) => p.year));
    expect(pick(choices.unlock, 'underScreen').year).toBeGreaterThanOrEqual(flexible);
    expect(pick(choices.cutout, 'under').year).toBeGreaterThanOrEqual(flexible);
    expect(pick(choices.port, 'none').year).toBeGreaterThanOrEqual(catalog.wireless[1]!.year);
    for (const r of catalog.refresh)
      expect(
        by(panels, r.year).some((p) => p.maxRefresh >= r.value),
        `${r.value} Hz`,
      ).toBe(true);
    for (const chip of chips) {
      const full = catalog.ram.find((r) => r.value === chip.maxRam);
      expect(full?.year, chip.id).toBeLessThanOrEqual(chip.year);
    }
  });
});

describe('chips', () => {
  const speeds = ['single', 'multi', 'graphics'] as const;

  it('start slow in 2007 and reach 100 in 2026', () => {
    for (const speed of speeds) {
      const first = chips.filter((c) => c.year === FIRST).map((c) => c[speed]);
      expect(Math.min(...first)).toBeGreaterThanOrEqual(0.3);
      expect(top(first)).toBeLessThanOrEqual(0.6);
      expect(top(chips.map((c) => c[speed]))).toBe(100);
    }
  });

  it('get faster every two years, on finer processes', () => {
    for (const year of years.slice(2)) {
      const now = by(chips, year);
      const before = by(chips, year - 2);
      for (const speed of speeds)
        expect(top(now.map((c) => c[speed])), `${speed} ${year}`).toBeGreaterThan(
          top(before.map((c) => c[speed])),
        );
      expect(Math.min(...now.map((c) => c.node))).toBeLessThanOrEqual(
        Math.min(...before.map((c) => c.node)),
      );
    }
  });

  it('improve within each maker’s line', () => {
    const lineOf = (c: (typeof chips)[number]) => `${c.maker} ${c.tier}`;
    for (const line of new Set(chips.map(lineOf))) {
      const own = chips.filter((c) => lineOf(c) === line).sort((a, b) => a.year - b.year);
      own.slice(1).forEach((chip, i) => {
        for (const speed of speeds) expect(chip[speed], chip.id).toBeGreaterThan(own[i]![speed]);
        expect(chip.node, chip.id).toBeLessThanOrEqual(own[i]!.node);
        expect(chip.cost, chip.id).toBeGreaterThan(own[i]!.cost);
      });
    }
  });

  it('cost what they should', () => {
    const flagships = (year: number) =>
      chips.filter((c) => c.tier === 'flagship' && c.year === year);
    for (const c of flagships(2010)) expect(c.cost >= 45 && c.cost <= 65, c.id).toBe(true);
    for (const c of flagships(2024)) expect(c.cost >= 100 && c.cost <= 150, c.id).toBe(true);
    // The economy plan buys Model One's processor for $30.
    expect(priceIn(pick(chips, 'tern20'), 2007)).toBe(30);
  });
});

describe('materials and colours', () => {
  it('keep shares between 0 and 1 and offer real finishes', () => {
    const finishes = choices.finish.map((f) => f.id);
    for (const m of [...frames, ...backs]) {
      for (const share of [m.toughness, m.feel, m.radio, m.heat])
        expect(share >= 0 && share <= 1, m.id).toBe(true);
      expect(m.finishes.length, m.id).toBeGreaterThan(0);
      for (const f of m.finishes) expect(finishes).toContain(f);
      expect(m.colours.length, m.id).toBeGreaterThanOrEqual(3);
      unique(m.colours);
    }
  });

  it('are valid lower-case hex, with no repeats', () => {
    const tints = stocks.map((s) => s.tint).filter((t) => t !== null);
    const suited = [...frames, ...backs].flatMap((m) => m.colours);
    const named = [...colours, ...backdrops].map((c) => c.hex);
    for (const hex of [...tints, ...suited, ...named]) expect(hex).toMatch(HEX);
    for (const list of [colours, backdrops]) {
      unique(list.map((c) => c.hex));
      unique(list.map((c) => c.name));
    }
    expect(colours.length).toBeGreaterThanOrEqual(64);
    expect(backdrops.length).toBeGreaterThanOrEqual(16);
  });
});

describe('logos', () => {
  const COUNT: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, Z: 0 };

  it('are unique and leave "monogram" free', () => {
    expect(logos.length).toBeGreaterThanOrEqual(24);
    unique(logos.map((l) => l.id));
    unique(logos.map((l) => l.path));
    expect(logos.map((l) => l.id)).not.toContain('monogram');
  });

  it.each(logos.map((l) => [l.id, l.path]))('%s: closed shapes inside the grid', (_, path) => {
    expect(path).toMatch(/^(M[^MZ]+Z)+$/);
    const steps = path.match(/[A-Za-z][^A-Za-z]*/g)!;
    for (const step of steps) {
      const rest = step.slice(1).trim();
      const numbers = rest ? rest.split(/\s+/).map(Number) : [];
      expect(numbers.length, step).toBe(COUNT[step[0]!]);
      for (const n of numbers) expect(n >= 0 && n <= 100, step).toBe(true);
    }
  });
});

describe('words that stay true', () => {
  const words: [string, string][] = [
    ...options.flatMap(([, list]) => list.map((o): [string, string] => [o.id, o.blurb])),
    ...Object.values(ladders).flatMap((list) =>
      list.map((a): [string, string] => [String(a.value), a.blurb ?? '']),
    ),
  ];
  it('do not claim what only holds in one year', () => {
    // A blurb is read in every year after the part arrived, next to parts that are newer.
    const dated =
      /\b(today|now(?! and then)|nowadays|modern|newest|latest|so far|last year|this year|the standard|used by everyone|you can buy|than anything else|no other phone|any phone|in any phone)\b/i;
    for (const [id, blurb] of words) expect(blurb, id).not.toMatch(dated);
  });
  it('leave the time a battery takes to the page that works it out', () => {
    for (const { value, blurb } of [...catalog.charge, ...catalog.wireless])
      expect(blurb, `${value} W`).not.toMatch(/\d+ (minutes|hours)|\bhours?\b|half full|full in/i);
  });
  it('call a chip hungry or frugal only when it is, among the chips of its year', () => {
    for (const chip of chips) {
      const peers = chips.filter((c) => c.year <= chip.year && c.year > chip.year - 3);
      const hungrier = peers.filter((c) => c.power > chip.power).length;
      const rank = hungrier / Math.max(1, peers.length - 1);
      if (/hungr|thirst|drains|shorter battery/i.test(chip.blurb))
        expect(rank, `${chip.name}: ${chip.blurb}`).toBeLessThanOrEqual(0.5);
      if (
        /\bsips\b|(stays|runs) cool|cool to the touch|gentle|easy on the battery|low power/i.test(
          chip.blurb,
        )
      )
        expect(rank, `${chip.name}: ${chip.blurb}`).toBeGreaterThanOrEqual(0.5);
    }
  });
});

describe('prices over the years', () => {
  const everything: Priced[] = [
    ...Object.values(parts).flat(),
    ...Object.values(ladders).flat(),
    ...groups.flatMap(([, list]) => list),
  ];

  it('are highest before a part arrives and in its first year, and only rise in a shortage', () => {
    for (const part of everything) {
      const list = years.map((year) => priceIn(part, year));
      list.slice(1).forEach((price, i) => {
        const short = part.fall && shortageOf(part.fall, years[i + 1]!);
        if (!short) expect(price).toBeLessThanOrEqual(list[i]!);
      });
      if (part.fall && [0, 1].some((by) => shortageOf(part.fall!, part.year + by))) continue;
      if (part.year > FIRST && part.cost > 1) {
        const [early, first, second] = [-1, 0, 1].map((by) => priceIn(part, part.year + by));
        // Card and paper cost the same in every year.
        if (part.fall === 'box') continue;
        expect(early).toBeGreaterThan(first!);
        expect(first).toBeGreaterThan(second!);
        expect(second).toBeCloseTo(part.cost, 2);
      }
    }
  });

  it('follow a rule for each kind, and stop falling at its floor', () => {
    const chip = pick(chips, 'tern30');
    const { first, keep, floor } = falls.chip;
    expect(priceIn(chip, 2010)).toBeCloseTo(chip.cost * (1 + first), 2);
    expect(priceIn(chip, 2013)).toBeCloseTo(chip.cost * keep ** 2, 2);
    expect(priceIn(chip, 2026)).toBeCloseTo(chip.cost * floor, 2);
    expect(priceIn({ year: 2015, cost: 4 }, 2026)).toBe(4);
  });

  it('keep every ladder climbing in every year', () => {
    for (const [name, list] of Object.entries(ladders))
      for (const year of years)
        by(list, year)
          .toSorted((a, b) => a.value - b.value)
          .reduce((low, high) => {
            expect(priceIn(high, year), `${name} ${high.value} in ${year}`).toBeGreaterThan(
              priceIn(low, year),
            );
            return high;
          });
  });

  it('can be laid over a list, once and not twice', () => {
    const shelf = pricedIn(panels, 2015);
    expect(pricedIn(panels, 2015)).toBe(shelf);
    expect(shelf.map((p) => p.id)).toEqual(panels.map((p) => p.id));
    shelf.forEach((p, i) => {
      expect(p.cost).toBe(priceIn(panels[i]!, 2015));
      expect(priceIn(p, 2015)).toBe(p.cost);
    });
  });
});

describe('every option has a plus and a minus', () => {
  const material = (m: Material) => [-m.density, m.toughness, m.feel, m.radio, m.heat];
  /** What can be measured about each kind. More is better. */
  const merits: [kind: string, list: Option[], of: (o: never) => number[]][] = [
    // prettier-ignore
    ['chips', chips, (c: (typeof chips)[number]) => [c.single, c.multi, c.graphics, -c.power, c.maxRam]],
    [
      'panels',
      panels,
      (p: (typeof panels)[number]) => [
        p.contrast,
        p.colour,
        -p.power,
        p.maxRefresh,
        p.maxBrightness,
        -p.thickness,
        Number(p.flexible),
      ],
    ],
    ['resolutions', resolutions, (r: (typeof resolutions)[number]) => [r.across, -r.power]],
    ['glasses', glasses, (g: (typeof glasses)[number]) => [g.toughness, g.scratch]],
    ...[...new Set(lenses.map((l) => l.type))].map(
      (type): [string, Option[], (l: Lens) => number[]] => [
        type,
        lenses.filter((l) => l.type === type),
        (l) => [l.quality, l.megapixels, l.zoom, -l.depth, -l.ring],
      ],
    ),
    ['selfies', selfies, (s: (typeof selfies)[number]) => [s.quality, s.megapixels]],
    ['frames', frames, material],
    ['backs', backs, material],
    ['coolings', coolings, (c: (typeof coolings)[number]) => [c.watts, -c.thickness, -c.weight]],
    // Only some radios reach a satellite.
    // prettier-ignore
    ['modems', modems, (m: (typeof modems)[number]) => [m.generation, -m.power, Number(/satellite/i.test(m.name))]],
  ];
  /** The first radio of a new network is there to be first. It is meant to be overtaken. */
  const PIONEERS = ['4gFirst', '5gFirst'];

  it.each(merits)('%s: nothing is better and cheaper than another of its time', (_, list, of) => {
    const measured = of as (o: Option) => number[];
    for (const year of years) {
      const shelf = by(list, year).map((o) => ({
        o,
        merits: [...measured(o), -priceIn(o, year)],
      }));
      for (const a of shelf)
        for (const b of shelf) {
          // What came out two years later may well be better at everything. That is progress.
          if (a === b || a.o.year >= b.o.year + 2 || PIONEERS.includes(b.o.id)) continue;
          const beaten = a.merits.every((merit, i) => merit >= b.merits[i]!);
          expect(beaten, `${a.o.id} beats ${b.o.id} in ${year}`).toBe(false);
        }
    }
  });
});
