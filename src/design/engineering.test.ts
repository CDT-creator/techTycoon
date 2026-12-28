import { describe, expect, it } from 'vitest';
import { catalog, type ChoiceGroup, choices } from './catalog';
import { newPhone } from './defaults';
import {
  type Facts,
  type Figures,
  figures,
  imperial,
  limits,
  measure,
  typical,
} from './engineering';
import { rivals, starters } from './presets';
import type { PhoneDesign } from './types';

/** Milliseconds for the tests that try many designs, in case the machine is busy. */
const SLOW = 60_000;
const presets = [...starters, ...rivals.map((r) => r.design)];

type Changes = {
  [K in keyof PhoneDesign]?: PhoneDesign[K] extends object
    ? Partial<PhoneDesign[K]>
    : PhoneDesign[K];
};
function change(d: PhoneDesign, over: Changes): PhoneDesign {
  const next: Record<string, unknown> = { ...d };
  for (const [key, value] of Object.entries(over))
    next[key] = typeof value === 'object' ? { ...d[key as 'body' | 'inside'], ...value } : value;
  return next as unknown as PhoneDesign;
}

/** A small seeded generator, so a failing design can be found again by its number. */
function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Anything the menus could make, sliders at their ends included. Even seeds keep to their year. */
function randomPhone(seed: number): PhoneDesign {
  const roll = dice(seed);
  const year = 2007 + Math.floor(roll() * 20);
  const open = <T extends { year: number }>(list: T[]) =>
    seed % 2 ? list : list.filter((o) => o.year <= year);
  const one = <T extends { year: number }>(list: T[]): T => {
    const from = open(list);
    return from[Math.floor(roll() * from.length)]!;
  };
  const part = (list: { id: string; year: number }[]) => one(list).id;
  const choice = <T extends string>(group: ChoiceGroup) => one(choices[group]).id as T;
  const coin = () => roll() < 0.5;
  const slide = (key: keyof typeof limits) => {
    const { min, max, step } = limits[key];
    const at = roll();
    if (at < 0.1) return min;
    if (at > 0.9) return max;
    return Number((min + Math.round((roll() * (max - min)) / step) * step).toFixed(2));
  };
  const base = newPhone({ id: `random-${seed}`, year, createdAt: 0, updatedAt: 0 });
  return change(base, {
    body: {
      width: slide('width'),
      height: slide('height'),
      thickness: slide('thickness'),
      radius: slide('radius'),
      backCurve: slide('backCurve'),
      profile: choice('profile'),
    },
    frame: { material: part(catalog.frames), finish: choice('finish') },
    back: {
      material: part(catalog.backs),
      finish: choice('finish'),
      pattern: choice('pattern'),
      patternStrength: slide('patternStrength'),
    },
    display: {
      panel: part(catalog.panels),
      resolution: part(catalog.resolutions),
      refresh: one(catalog.refresh).value,
      brightness: slide('brightness'),
      glass: part(catalog.glasses),
      cutout: choice('cutout'),
      bezelSide: slide('bezelSide'),
      bezelTop: slide('bezelTop'),
      bezelBottom: slide('bezelBottom'),
      curve: slide('curve'),
    },
    front: { button: choice('frontButton'), selfie: part(catalog.selfies) },
    camera: {
      lenses: Array.from({ length: 1 + Math.floor(roll() * 5) }, () => part(catalog.lenses)),
      arrangement: choice('arrangement'),
      housing: choice('housing'),
      place: choice('cameraPlace'),
      bump: slide('bump'),
      scale: slide('scale'),
      flash: choice('flash'),
    },
    details: {
      port: choice('port'),
      headphone: coin(),
      grille: choice('grille'),
      sideKey: choice('sideKey'),
      antennaLines: coin(),
      simTray: coin(),
      stylus: roll() < 0.3,
      cardSlot: coin(),
      openBack: roll() < 0.3,
    },
    inside: {
      chip: part(catalog.chips),
      ram: one(catalog.ram).value,
      storage: one(catalog.storage).value,
      battery: slide('battery'),
      cooling: part(catalog.coolings),
      charge: one(catalog.charge).value,
      wireless: one(catalog.wireless).value,
      modem: part(catalog.modems),
      unlock: choice('unlock'),
      speakers: choice('speakers'),
      haptics: choice('haptics'),
      water: choice('water'),
      nfc: coin(),
      infrared: coin(),
      fmRadio: coin(),
    },
    brand: { place: choice('logoPlace'), finish: choice('logoFinish'), size: slide('logoSize') },
    box: {
      style: choice('boxStyle'),
      stock: part(catalog.stocks),
      room: slide('room'),
      contents: open(catalog.boxItems).flatMap((item) => (roll() < 0.2 ? [item.id] : [])),
    },
  });
}

const scoresOf = (f: Figures) => ({ ...f.scores, overall: f.overall });
const titles = (f: Figures, level?: 'stop' | 'warn' | 'tip') =>
  f.problems.filter((p) => !level || p.level === level).map((p) => p.title);

/** Every number in the figures, with its path, except inside the fixes. */
function numbers(value: unknown, path = ''): [string, number][] {
  if (typeof value === 'number') return [[path, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) => numbers(inner, `${path}.${key}`));
}

/** Every sentence a player can read about a phone. */
const textsOf = (f: Figures) => [
  ...f.problems.flatMap((p) => [p.title, p.detail, p.fix?.label ?? 'none']),
  ...Object.values(scoresOf(f)).flatMap((s) => s.reasons.map((r) => r.text)),
  ...Object.values(f.tastes).flatMap((list) => list.map((t) => t.text)),
];

function expectSound(f: Figures, name: string) {
  const broken = numbers(f).filter(([, n]) => !Number.isFinite(n));
  expect(broken, name).toEqual([]);
  for (const [id, { value, reasons }] of Object.entries(scoresOf(f))) {
    const where = `${id} of ${name}`;
    expect(value, where).toBeGreaterThanOrEqual(0);
    expect(value, where).toBeLessThanOrEqual(100);
    expect(
      reasons.reduce((sum, r) => sum + r.effect, 0),
      where,
    ).toBe(value);
    expect(
      reasons.every((r) => Number.isInteger(r.effect)),
      where,
    ).toBe(true);
    expect(reasons.length, where).toBeGreaterThanOrEqual(3);
    // Extras has the longest list: a line for each kind of extra, the support promise among them.
    expect(reasons.length, where).toBeLessThanOrEqual(id === 'extras' ? 13 : 8);
    expect(new Set(reasons.map((r) => r.text)).size, where).toBe(reasons.length);
  }
  expect(new Set(titles(f)).size, `${name} repeats a problem`).toBe(f.problems.length);
  for (const text of textsOf(f)) {
    expect(text, name).not.toMatch(/NaN|undefined|Infinity|null/);
    // For a player who chose inches and ounces, not a millimetre or a gram is left.
    expect(imperial(text), name).not.toMatch(/\d\s?(mm|g)\b/);
  }
}

describe('a modern phone', () => {
  const f = figures(newPhone());

  it('can be built, and buyers have nothing to complain about', () => {
    expect(titles(f, 'stop')).toEqual([]);
    expect(titles(f, 'warn')).toEqual([]);
  });

  it('weighs, costs and lasts what a real one does', () => {
    expect(f.weight).toBeGreaterThan(155);
    expect(f.weight).toBeLessThan(230);
    expect(f.cost.total).toBeGreaterThan(230);
    expect(f.cost.total).toBeLessThan(330);
    expect(f.battery.hours).toBeGreaterThan(10);
    expect(f.battery.hours).toBeLessThan(18);
    expect(f.thinnest).toBeGreaterThan(6);
    expect(f.thinnest).toBeLessThanOrEqual(newPhone().body.thickness);
  });

  it('has lines that add up', () => {
    for (const d of presets) {
      const { cost, space } = figures(d);
      const costs = cost.lines.reduce((sum, l) => sum + l.amount, 0);
      const volumes = space.lines.reduce((sum, l) => sum + l.volume, 0);
      expect(costs, d.name).toBeCloseTo(cost.total, 1);
      expect(volumes, d.name).toBeCloseTo(space.used, 1);
    }
  });
});

describe('phones people remember', () => {
  const named = (name: string) => figures(presets.find((d) => d.name === name)!);

  it('weigh what they should in 2007 and in 2026', () => {
    expect(named('Lantern').weight).toBeGreaterThanOrEqual(110);
    expect(named('Lantern').weight).toBeLessThanOrEqual(140);
    expect(named('Spire').weight).toBeGreaterThanOrEqual(170);
    expect(named('Spire').weight).toBeLessThanOrEqual(230);
  });

  it('cost what they should at both ends of the market', () => {
    for (const name of ['Tuppence', 'Pith']) {
      expect(named(name).cost.total, name).toBeGreaterThan(100);
      expect(named(name).cost.total, name).toBeLessThan(160);
    }
    for (const name of ['Salon', 'Fifty', 'Spire']) {
      expect(named(name).cost.total, name).toBeGreaterThan(380);
      expect(named(name).cost.total, name).toBeLessThan(600);
    }
  });

  it('score low on speed when they are cheap and high when they are fast', () => {
    expect(named('Tuppence').scores.speed.value).toBeLessThan(45);
    expect(named('Furnace').scores.speed.value).toBeGreaterThan(90);
  });
});

describe('typical', () => {
  it('gets better every year or stays level, and holds at both ends', () => {
    for (let year = 2008; year <= 2026; year++) {
      expect(typical(year).hours).toBeGreaterThanOrEqual(typical(year - 1).hours - 0.5);
      expect(typical(year).weight).toBeGreaterThan(90);
    }
    expect(typical(1990)).toBe(typical(2007));
    expect(typical(2050)).toBe(typical(2026));
  });
});

describe('one change at a time', () => {
  const samples = [
    newPhone(),
    ...presets,
    ...Array.from({ length: 60 }, (_, seed) => randomPhone(seed)),
  ];
  const DUST = 1e-9;

  /** Walks one value upwards on every sample and compares each step with the one before. */
  function walk<T>(
    values: T[],
    apply: (value: T) => Changes,
    check: (before: Facts, after: Facts, name: string) => void,
  ) {
    for (const d of samples) {
      const steps = values.map((value) => measure(change(d, apply(value))));
      steps.slice(1).forEach((after, i) => check(steps[i]!, after, `${d.id} at step ${i + 1}`));
    }
  }

  it('a larger battery lasts longer and weighs more', () => {
    walk(
      [500, 1500, 3000, 4500, 6000, 10000],
      (battery) => ({ inside: { battery } }),
      (a, b, name) => {
        expect(b.hours, name).toBeGreaterThan(a.hours);
        expect(b.weight, name).toBeGreaterThan(a.weight);
      },
    );
  });

  it('a thicker phone never runs hotter, holds less or bends more easily', () => {
    walk(
      [4.5, 6, 7.5, 9, 12, 16, 20],
      (thickness) => ({ body: { thickness } }),
      (a, b, name) => {
        expect(b.heat.skin, name).toBeLessThanOrEqual(a.heat.skin + DUST);
        expect(b.heat.held, name).toBeGreaterThanOrEqual(a.heat.held - DUST);
        expect(b.batteryRoom, name).toBeGreaterThanOrEqual(a.batteryRoom - DUST);
        expect(b.strength, name).toBeGreaterThanOrEqual(a.strength - DUST);
        expect(b.weight, name).toBeGreaterThan(a.weight);
      },
    );
  });

  it('a wider or taller phone never has less room, once there is any room at all', () => {
    const roomier = (a: Facts, b: Facts, name: string) => {
      if (a.batteryRoom > 0) expect(b.batteryRoom, name).toBeGreaterThanOrEqual(a.batteryRoom);
    };
    walk([46, 58, 70, 80, 90], (width) => ({ body: { width } }), roomier);
    walk([90, 115, 140, 165, 185], (height) => ({ body: { height } }), roomier);
  });

  it('a brighter, faster screen never lasts longer', () => {
    const hungrier = (a: Facts, b: Facts, name: string) =>
      expect(b.hours, name).toBeLessThanOrEqual(a.hours + DUST);
    walk([150, 500, 1500, 3000, 6000], (brightness) => ({ display: { brightness } }), hungrier);
    const speeds = catalog.refresh.map((r) => r.value).sort((a, b) => a - b);
    walk(speeds, (refresh) => ({ display: { refresh } }), hungrier);
  });

  it('stronger cooling never runs hotter', () => {
    const list = [...catalog.coolings].sort((a, b) => a.watts - b.watts).map((c) => c.id);
    walk(
      list,
      (cooling) => ({ inside: { cooling } }),
      (a, b, name) => {
        expect(b.heat.held, name).toBeGreaterThanOrEqual(a.heat.held - DUST);
        expect(b.heat.skin, name).toBeLessThanOrEqual(a.heat.skin + DUST);
      },
    );
  });

  it(
    'more memory and storage never make it slower or cheaper',
    () => {
      const ladder = (key: 'ram' | 'storage') =>
        catalog[key].map((o) => o.value).sort((a, b) => a - b);
      for (const d of samples)
        for (const key of ['ram', 'storage'] as const) {
          const steps = ladder(key).map((value) =>
            figures(change(d, { inside: { [key]: value } })),
          );
          steps.slice(1).forEach((after, i) => {
            const before = steps[i]!;
            const name = `${key} step ${i + 1} of ${d.id}`;
            expect(after.scores.speed.value, name).toBeGreaterThanOrEqual(
              before.scores.speed.value,
            );
            expect(after.cost.total, name).toBeGreaterThanOrEqual(before.cost.total);
          });
        }
    },
    SLOW,
  );

  it('the same phone never looks faster or sharper in a later year', () => {
    for (const d of presets) {
      const then = figures(d).scores;
      const later = figures({ ...d, year: 2026 }).scores;
      for (const id of ['speed', 'screen', 'camera'] as const)
        expect(later[id].value, `${id} of ${d.name}`).toBeLessThanOrEqual(then[id].value + 1);
    }
  });
});

describe('fitting everything in', () => {
  it('is only possible at the thinnest or above', () => {
    for (let seed = 0; seed < 600; seed++) {
      const d = randomPhone(seed);
      const { thinnest } = figures(d);
      expect(measure(d).fits, `seed ${seed}`).toBe(thinnest <= d.body.thickness + 1e-6);
      if (thinnest > limits.thickness.max || thinnest < limits.thickness.min) continue;
      const slimmest = change(d, { body: { thickness: thinnest } });
      expect(measure(slimmest).fits, `seed ${seed} at ${thinnest} mm`).toBe(true);
    }
  });
});

describe('problems', () => {
  const COUNT = 400;

  it(
    'can all be solved: a fix removes its problem, and advice never makes a phone impossible',
    () => {
      for (let seed = 0; seed < COUNT; seed++) {
        const d = randomPhone(seed);
        const f = figures(d);
        const before = titles(f, 'stop');
        const copy = structuredClone(d);
        for (const p of f.problems) {
          const name = `"${p.title}" for seed ${seed}`;
          if (p.level === 'stop') expect(p.fix, name).toBeDefined();
          if (!p.fix) continue;
          const after = figures(p.fix.apply(d));
          expect(titles(after), name).not.toContain(p.title);
          if (p.level === 'stop') continue;
          const added = titles(after, 'stop').filter((title) => !before.includes(title));
          expect(added, `${name}, fixed by "${p.fix.label}"`).toEqual([]);
        }
        expect(d, `seed ${seed} was changed by a fix`).toEqual(copy);
      }
    },
    SLOW,
  );

  it(
    'never ask for opposite things',
    () => {
      // Seed 10485 was once told to be both thinner and thicker.
      for (const seed of [10485, ...Array.from({ length: 3000 }, (_, i) => i)]) {
        const d = randomPhone(seed);
        const now = new Map(numbers(d));
        const moves = new Map<string, { way: number; title: string }>();
        for (const { fix, title } of figures(d).problems)
          for (const [path, n] of fix ? numbers(fix.apply(d)) : []) {
            const way = Math.sign(n - (now.get(path) ?? n));
            const other = moves.get(path);
            if (!way) continue;
            const clash = other && other.way !== way ? `"${title}" against "${other.title}"` : '';
            expect(clash, `${path} for seed ${seed}`).toBe('');
            moves.set(path, { way, title });
          }
      }
    },
    SLOW,
  );

  it(
    'run out when every fix is taken in turn, and leave a phone that can be built',
    () => {
      for (let seed = 0; seed < COUNT / 2; seed++) {
        let d = randomPhone(seed);
        let next = figures(d).problems.find((p) => p.fix);
        for (let round = 0; next && round < 60; round++) {
          d = next.fix!.apply(d);
          next = figures(d).problems.find((p) => p.fix);
        }
        expect(next?.title, `seed ${seed}`).toBeUndefined();
        expect(titles(figures(d), 'stop'), `seed ${seed}`).toEqual([]);
      }
    },
    SLOW,
  );

  it('speak of no year that has not come, and nor do the scores', () => {
    for (let seed = 0; seed < COUNT; seed++) {
      const d = randomPhone(seed);
      const { problems, scores, tastes, overall } = figures(d);
      const said = [
        ...problems.flatMap((p) => [p.title, p.detail, p.fix?.label ?? '']),
        ...[overall, ...Object.values(scores)].flatMap((s) => s.reasons.map((r) => r.text)),
        ...Object.values(tastes).flatMap((list) => list.map((t) => t.text)),
      ];
      for (const text of said) {
        const years = [...text.matchAll(/(?<![\d,.$])20[0-4]\d(?![\d,]|\u00a0)/g)].map(Number);
        expect(Math.max(0, ...years), `seed ${seed}: ${text}`).toBeLessThanOrEqual(d.year);
      }
    }
  });

  it('come in many kinds, with stops first', () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < COUNT; seed++) {
      const { problems } = figures(randomPhone(seed));
      problems.forEach((p) => kinds.add(p.title));
      const order = problems.map((p) => ['stop', 'warn', 'tip'].indexOf(p.level));
      expect(order, `seed ${seed}`).toEqual([...order].sort((a, b) => a - b));
    }
    expect(kinds.size).toBeGreaterThanOrEqual(45);
  });

  it('point at a part of the design', () => {
    for (let seed = 0; seed < 200; seed++)
      for (const p of figures(randomPhone(seed)).problems)
        expect(newPhone()).toHaveProperty(p.group);
  });
});

describe('any design at all', () => {
  it(
    'gives sound numbers for 3,000 random phones',
    () => {
      for (let seed = 0; seed < 3000; seed++)
        expectSound(figures(randomPhone(seed)), `seed ${seed}`);
    },
    SLOW,
  );

  it('gives sound numbers with every slider at one end', () => {
    for (const end of ['min', 'max'] as const) {
      const at = (key: keyof typeof limits) => limits[key][end];
      const d = change(newPhone(), {
        body: {
          width: at('width'),
          height: at('height'),
          thickness: at('thickness'),
          radius: at('radius'),
          backCurve: at('backCurve'),
        },
        display: {
          brightness: at('brightness'),
          bezelSide: at('bezelSide'),
          bezelTop: at('bezelTop'),
          bezelBottom: at('bezelBottom'),
          curve: at('curve'),
        },
        camera: { bump: at('bump'), scale: at('scale') },
        inside: { battery: at('battery') },
        brand: { size: at('logoSize') },
        box: { room: at('room') },
      });
      expectSound(figures(d), `everything at ${end}`);
    }
  });

  it('survives a damaged save', () => {
    const damaged: Changes[] = [
      { camera: { lenses: [] } },
      { camera: { lenses: ['gone', 'gone'] } },
      { body: { width: 0, height: 0, thickness: 0, radius: 0 } },
      { body: { radius: 500 } },
      { inside: { battery: 0, ram: 0, storage: 0, chip: 'gone' } },
      { display: { bezelSide: 60, bezelTop: 200, resolution: 'gone', brightness: 0 } },
      { box: { contents: ['gone'], stock: 'gone' } },
      { year: 1950 },
      { year: 2100 },
    ];
    damaged.forEach((over, i) => expectSound(figures(change(newPhone(), over)), `damage ${i}`));
  });

  it('gives the same answer every time', () => {
    for (let seed = 0; seed < 100; seed++) {
      const d = randomPhone(seed);
      const first = JSON.stringify(figures(d));
      expect(JSON.stringify(figures(structuredClone(d)))).toBe(first);
    }
  });

  it('takes less than a millisecond, for good phones and for hopeless ones', () => {
    const hopeless = Array.from({ length: 200 }, (_, seed) => randomPhone(seed));
    for (const designs of [presets, hopeless]) {
      // The quickest of several goes for each phone, because the machine may be busy with others.
      const quickest = designs.map((d) =>
        Math.min(
          ...Array.from({ length: 12 }, () => {
            const start = performance.now();
            figures(d);
            return performance.now() - start;
          }),
        ),
      );
      const each = quickest.reduce((sum, ms) => sum + ms, 0) / designs.length;
      expect(each).toBeLessThan(1);
    }
    // The figure is an average of best goes, but a busy machine takes its time over all of them.
  }, 30_000);
});
