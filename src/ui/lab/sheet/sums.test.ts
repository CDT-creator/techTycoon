import { describe, expect, it } from 'vitest';
import { buyerBy, buyers } from '../../../design/buyers';
import { rivals, starters } from '../../../design/presets';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { YEARS } from '../../../design/years';
import { backdate } from '../../design/backdate';
import { figuresOf } from '../../design/figures';
import { unitsFor } from '../../design/units';
import { sidesOf } from '../../../design/engineering/rounding';
import { budgetsOf, finest } from './budgets';
import { featureWork } from './featureWork';
import { newParts } from './newParts';
import { bestFor, betterFor, crowd, fitFor, weighsMost, WISHES_MET } from './people';
import { adviceOn, pricingOf } from './price';
import { storyOf } from './stories';
import { arrivedBetween, swapsOf } from './swaps';

const units = unitsFor('metric');
const by = (name: string) => starters.find((d) => d.name === name)!;
const nightjar = by('Nightjar');

describe('budgets', () => {
  it('puts the tightest first, and says so when it is broken', () => {
    for (const d of starters) {
      const list = budgetsOf(d, units);
      expect(list.map((b) => b.used)).toEqual(list.map((b) => b.used).sort((a, b) => b - a));
      expect(list).toHaveLength(4);
    }
    const stuffed: PhoneDesign = {
      ...nightjar,
      inside: { ...nightjar.inside, battery: 9000 },
    };
    const [first] = budgetsOf(stuffed, units);
    expect(first!.id).toBe('space');
    expect(first!.used).toBeGreaterThan(1);
    expect(first!.says).toMatch(/^The parts need .* more than there is\.$/);
  });
  const budget = (d: PhoneDesign, id: string) => budgetsOf(d, units).find((b) => b.id === id)!;
  /** "46.8 / 47.1 cm³" as two numbers. */
  const sides = (text: string) => text.match(/[\d.]+/g)!.map(Number) as [number, number];
  it('says what its two figures say', () => {
    for (const d of [...starters, template(2007, 'middle'), template(2014, 'middle')])
      for (const { id, text, says, used } of budgetsOf(d, units)) {
        const [need, have] = sides(text);
        expect(need > have, `${d.name}, ${id}`).toBe(used > 1.0001);
        const by = /(\d+\.\d)\u00a0(?:cm³|W|hours)/.exec(says);
        if (by) expect(Math.abs(have - need), says).toBeCloseTo(Number(by[1]), 5);
      }
  });
  it('are as fine as the units of the player', () => {
    expect(finest(units).thick).toBe(0.1);
    const u = unitsFor('imperial');
    const [need, have] = sidesOf(8.5, 8.4, finest(u).thick);
    expect([need, have].map(u.thick)).toEqual(['0.34\u00a0in', '0.33\u00a0in']);
  });
  it('leaves the thickness that the drawing board leaves', () => {
    for (const d of starters)
      expect(sides(budget(d, 'thickness').text)[0]).toBe(figuresOf(d).thinnest);
  });
  it('is short by something when the battery is a little too small', () => {
    const usual = template(2024, 'middle');
    const flat = (battery: number) => ({ ...usual, inside: { ...usual.inside, battery } });
    const runsFlat = (d: PhoneDesign) =>
      figuresOf(d).problems.some((p) => p.title === 'It runs flat early');
    let short = 4500;
    while (!runsFlat(flat(short))) short -= 10;
    expect(budget(flat(short), 'hours').says).toMatch(/^It stops 0\.[1-9]\u00a0hours before/);
    expect(budget(flat(short + 10), 'hours').says).toMatch(/longer than buyers/);
  });
});

describe('pricing', () => {
  it('names the range that suits both the margin and the buyers', () => {
    const { cost, room, sensible, usual } = pricingOf({ ...nightjar, aim: 'everyday' });
    expect(sensible[0]).toBeCloseTo(cost * 1.7);
    expect(room![0]).toBe(Math.max(sensible[0], usual[0]));
    expect(room![1]).toBe(Math.min(sensible[1], usual[1]));
  });
  it('says how much has to come out of a phone that is too dear', () => {
    const d: PhoneDesign = { ...by('Joust'), aim: 'students' };
    const pricing = pricingOf(d);
    expect(pricing.verdict).toBe('dear');
    expect(pricing.room).toBeNull();
    const less = Number(/Take \$([\d.]+) out/.exec(adviceOn(d, pricing))![1]);
    expect((pricing.cost - less) * 1.7).toBeCloseTo(pricing.usual[1], 0);
  });
  it('sees money left on the table', () => {
    const d: PhoneDesign = { ...by('Tuppence'), aim: 'creators' };
    expect(pricingOf(d).verdict).toBe('cheap');
  });
});

describe('people', () => {
  it('writes crowds and wishes the way people say them', () => {
    expect(crowd(4_815_000)).toBe('4.8 million');
    expect(crowd(400_000)).toBe('400,000');
    expect(weighsMost(buyerBy('everyday'))).toBe('Camera, battery and screen');
  });
  it('sends a phone to another group only when they like it clearly better', () => {
    for (const d of [...starters, ...rivals.map((r) => r.design)])
      expect(betterFor(d), d.name).toBeUndefined();
    expect(betterFor({ ...by('Darkroom'), aim: 'students' })).toBe('creators');
  });
  it('fits a phone to a group, score by score', () => {
    const { value, lines } = fitFor(nightjar, 'power');
    expect(lines).toHaveLength(7);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(4);
  });
});

describe('likes and dislikes', () => {
  const darkroom = by('Darkroom');
  it('are part of every fit, and can be added up as they are written', () => {
    for (const d of starters)
      for (const { id } of buyers) {
        const { exact, lines, tastes } = fitFor(d, id);
        const sum = [...lines, ...tastes].reduce((all, { effect }) => all + effect, WISHES_MET);
        expect(sum).toBeCloseTo(exact, 9);
        for (const { effect } of [...lines, ...tastes])
          expect(effect).toBeCloseTo(Math.round(effect * 100) / 100, 9);
      }
  });
  it('send a camera phone to creators, and tell students that they cannot pay for it', () => {
    expect(bestFor(darkroom)).toBe('creators');
    const [first] = fitFor(darkroom, 'students').tastes;
    expect(first!.effect).toBeLessThan(-0.5);
    expect(first!.text).toMatch(/^It has to sell for \$\d+, and they stop at \$310\.$/);
  });
});

describe('the work in the features', () => {
  it('names what takes most of the days, and never more than there are', () => {
    for (const d of starters) {
      const { days, most, usual } = featureWork(d);
      expect(days).toBe(figuresOf(d).work.days);
      expect(most.reduce((sum, f) => sum + f.days, 0)).toBeLessThanOrEqual(days);
      expect(most.map((f) => f.days)).toEqual(most.map((f) => f.days).toSorted((a, b) => b - a));
      expect(usual.days).toBeGreaterThan(0);
    }
    const plain = { ...template(2024, 'entry') };
    const pen = { ...plain, details: { ...plain.details, stylus: true } };
    expect(featureWork(pen).most[0]).toEqual({ name: 'the stylus', days: 8 });
  });
});

describe('new parts', () => {
  it('lists what arrives in the year of the phone', () => {
    expect(newParts({ ...nightjar, year: 2020 }).map((p) => p.name)).not.toContain('5G');
    const early: PhoneDesign = {
      ...nightjar,
      year: 2020,
      inside: { ...nightjar.inside, modem: '5g' },
    };
    expect(newParts(early)).toContainEqual({ name: '5G', station: 'core' });
  });
  it('counts nothing as new when the game begins', () => {
    expect(newParts(backdate(nightjar, { year: 2007, day: '01-01' }))).toEqual([]);
  });
});

describe('swaps', () => {
  it('names every part that gives way to an older one', () => {
    const swaps = swapsOf(nightjar, backdate(nightjar, { year: 2010 }));
    const labels = swaps.map((s) => s.label);
    expect(labels).toEqual(expect.arrayContaining(['Chip', 'Memory', 'Battery']));
    expect(swaps.every((s) => s.from !== s.to)).toBe(true);
    expect(swapsOf(nightjar, nightjar)).toEqual([]);
  });
  it('counts what arrives between two years', () => {
    expect(arrivedBetween({ year: 2012 }, { year: 2012 })).toBe(0);
    expect(arrivedBetween({ year: 2007 }, { year: 2026 })).toBe(
      arrivedBetween({ year: 2007 }, { year: 2015 }) +
        arrivedBetween({ year: 2015 }, { year: 2026 }),
    );
  });
});

describe('stories', () => {
  it('say the same of the heat as of the speed that is left', () => {
    for (const d of [...starters, ...YEARS.map((year) => template(year, 'middle'))]) {
      const [heat, speed] = [storyOf('heat', d, units), storyOf('speed', d, units)];
      const calm = speed.figure === '100%';
      expect(heat.says, d.name).toMatch(calm ? /never has to slow down/ : `to ${speed.figure} of`);
      expect(heat.says).not.toContain('0.0');
    }
  });
  it('adds up to the figure it explains', () => {
    for (const d of starters) {
      const total = (id: 'cost' | 'weight' | 'space') =>
        storyOf(id, d, units).lines.reduce((sum, l) => sum + l.amount, 0);
      const f = figuresOf(d);
      expect(total('cost')).toBeCloseTo(f.cost.total, 1);
      expect(Math.abs(total('weight') - f.weight)).toBeLessThan(1);
      expect(total('space')).toBeCloseTo(f.space.used, 1);
    }
  });
  it('adds up as it is written, in either units', () => {
    const number = (text: string) => Number(text.replace(/[^\d.]/g, ''));
    for (const u of [units, unitsFor('imperial')])
      for (const d of [...starters, template(2007, 'middle')])
        for (const id of ['cost', 'weight', 'space', 'hours'] as const) {
          const { figure, lines, says } = storyOf(id, d, u);
          const sum = lines.reduce((all, l) => all + number(l.text), 0);
          const [first, second] = figure.match(/[\d.]+/g)!.map(Number);
          expect(sum, `${id} of ${d.name}`).toBeCloseTo(id === 'hours' ? 100 : first!, 5);
          if (id === 'space' && second! > first!)
            expect(second! - first!).toBeCloseTo(number(says.split('cm³')[0]!), 5);
        }
  });
});
