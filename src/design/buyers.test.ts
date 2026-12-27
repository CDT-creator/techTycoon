import { describe, expect, it } from 'vitest';
import { buyerBy, buyers, fitOf, marketOf, peopleIn, wishesOf } from './buyers';
import { figures, LEAST_MARKUP, measure, type ScoreId } from './engineering';
import { tastesOf } from './engineering/tastes';
import { klasses, template } from './templates';
import { rivals, starters } from './presets';
import type { BuyerId, PhoneDesign } from './types';
import { YEARS } from './years';

const scoresOf = (d: PhoneDesign) =>
  Object.fromEntries(
    Object.entries(figures(d).scores).map(([id, score]) => [id, score.value]),
  ) as Record<ScoreId, number>;
const fullFit = (d: PhoneDesign, id: BuyerId) =>
  fitOf(scoresOf(d), id, d.year, figures(d).tastes[id]);
const fit = (d: PhoneDesign, id: BuyerId) => fullFit(d, id).exact;

describe('the five groups', () => {
  it('have a face, a wish and weights that add up to 1', () => {
    expect(buyers.map((b) => b.name)).toEqual([
      'Students',
      'Everyday',
      'Creators',
      'Power users',
      'Business',
    ]);
    for (const { face, wish, weights } of buyers) {
      expect(face).toMatch(/^[A-Z][a-z]+, \d\d$/);
      expect(wish).toMatch(/^[A-Z].+\.$/);
      const sum = Object.values(weights).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 9);
    }
  });

  it('weigh most what the design document says they do', () => {
    const heaviest = (id: (typeof buyers)[number]['id']) =>
      Object.entries(buyerBy(id).weights)
        .toSorted(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([score]) => score);
    expect(heaviest('students')).toEqual(['battery', 'comfort', 'build']);
    expect(heaviest('everyday').slice(0, 2)).toEqual(['camera', 'battery']);
    expect(heaviest('creators')).toEqual(['camera', 'screen', 'extras']);
    expect(heaviest('power')).toEqual(['speed', 'screen', 'battery']);
    expect(heaviest('business')).toEqual(['battery', 'extras', 'build']);
  });

  it('want exactly what section 8 says in 2007, and change their minds slowly', () => {
    expect(wishesOf('everyday', 2007)).toEqual({
      speed: 60,
      screen: 60,
      camera: 62,
      battery: 62,
      build: 60,
      comfort: 60,
      extras: 58,
    });
    expect(buyerBy('everyday').weights).toEqual({
      speed: 0.1,
      screen: 0.15,
      camera: 0.25,
      battery: 0.2,
      build: 0.15,
      comfort: 0.1,
      extras: 0.05,
    });
    for (const { id } of buyers)
      for (const year of YEARS.slice(1)) {
        const [before, now] = [wishesOf(id, year - 1), wishesOf(id, year)];
        for (const score of Object.keys(now) as ScoreId[])
          expect(Math.abs(now[score] - before[score]), `${id} ${score} ${year}`).toBeLessThan(2);
      }
  });
});

describe('the market', () => {
  it('has the size of the economy plan: 1.0m buyers in 2007, 10.7m in 2020, then 8% a year', () => {
    expect(peopleIn(2007)).toBe(1_000_000);
    expect(peopleIn(2020) / 1e6).toBeCloseTo(10.7, 1);
    expect(peopleIn(2021) / peopleIn(2020)).toBeCloseTo(1.08, 3);
    expect(marketOf('everyday', 2007).people).toBe(400_000);
  });

  it('is shared out completely in every year', () => {
    for (const year of YEARS) {
      const shares = buyers.map((b) => marketOf(b.id, year).share);
      expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
    }
  });

  it('pays what the document says, and a little more every year', () => {
    expect(marketOf('students', 2007).price).toEqual([90, 180]);
    expect(marketOf('creators', 2020).price).toEqual([600, 1100]);
    expect(marketOf('business', 2020).share).toBe(0.13);
    for (const { id } of buyers)
      for (const year of YEARS.slice(1)) {
        const [before, now] = [marketOf(id, year - 1).price, marketOf(id, year).price];
        expect(now[0]).toBeGreaterThanOrEqual(before[0]);
        expect(now[1]).toBeGreaterThanOrEqual(before[1]);
        expect(now[0]).toBeLessThan(now[1]);
      }
  });
});

describe('Fit', () => {
  const wishes = wishesOf('everyday', 2007);
  const moved = (over: Partial<Record<ScoreId, number>>) =>
    fitOf({ ...wishes, ...over }, 'everyday', 2007);

  it('is 3.0 when every wish is met exactly', () => {
    for (const { id } of buyers)
      for (const year of [2007, 2016, 2026])
        expect(fitOf(wishesOf(id, year), id, year).value).toBe(3);
  });

  it('gains half as much above a wish as it loses below it, for 20 points at most', () => {
    const line = (camera: number) => moved({ camera }).lines.find((l) => l.score === 'camera')!;
    // 0.125, counted in hundredths like every effect.
    expect(line(72).effect).toBe(0.13);
    expect(line(52).effect).toBe(-10 * 0.1 * 0.25);
    expect(line(82).effect).toBe(20 * 0.05 * 0.25);
    expect(line(100).effect).toBeCloseTo(20 * 0.05 * 0.25, 9);
    expect(line(72)).toMatchObject({ ours: 72, wanted: 62, weight: 0.25 });
  });

  it('stays between 0 and 4', () => {
    const all = (value: number) =>
      Object.fromEntries(Object.keys(wishes).map((id) => [id, value])) as Record<ScoreId, number>;
    expect(fitOf(all(0), 'everyday', 2007).value).toBe(0);
    expect(fitOf(all(100), 'everyday', 2007).value).toBe(4);
  });

  it('works out the worked example of the document', () => {
    const modelOne = {
      speed: 60,
      screen: 64,
      camera: 38,
      battery: 66,
      build: 56,
      comfort: 64,
      extras: 52,
    };
    const { value, lines } = fitOf(modelOne, 'everyday', 2007);
    expect(value).toBe(2.4);
    expect(lines.map((l) => Number(l.effect.toFixed(2)))).toEqual([
      0, 0.03, -0.6, 0.04, -0.06, 0.02, -0.03,
    ]);
  });
});

describe('phones and the people they are for', () => {
  it('scores the middle phone of 2007 like Model One, with the camera as its weak spot', () => {
    const scores = scoresOf(template(2007, 'middle'));
    const wanted = {
      speed: 60,
      screen: 64,
      camera: 38,
      battery: 66,
      build: 56,
      comfort: 64,
      extras: 52,
    };
    for (const [id, value] of Object.entries(wanted))
      expect(Math.abs(scores[id as ScoreId] - value), id).toBeLessThanOrEqual(4);
    const { value, lines } = fitOf(scores, 'everyday', 2007);
    expect(value).toBe(2.4);
    expect(lines.reduce((low, l) => (l.effect < low.effect ? l : low)).score).toBe('camera');
    const reasons = figures(template(2007, 'middle')).scores.camera.reasons;
    expect(reasons[0]!.text).toContain('2 MP fixed focus');
  });

  it('gives each group a class of phone that suits it, in every year', () => {
    for (const year of YEARS) {
      const of = (klass: (typeof klasses)[number], id: BuyerId) => fit(template(year, klass), id);
      expect(of('middle', 'everyday'), `everyday ${year}`).toBeGreaterThanOrEqual(2.1);
      expect(of('entry', 'students'), `students ${year}`).toBeGreaterThanOrEqual(2.3);
      for (const id of ['creators', 'power', 'business'] as const) {
        expect(of('top', id), `${id} ${year}`).toBeGreaterThanOrEqual(2.6);
        expect(of('top', id), `${id} ${year}`).toBeGreaterThan(of('middle', id));
      }
      expect(of('middle', 'creators'), `creators ${year}`).toBeLessThan(2);
      // The dearest phone in the shop is not a phone for Mina, however good it is.
      expect(of('top', 'students'), `students ${year}`).toBeLessThan(of('entry', 'students'));
    }
  });

  it('suits a phone best to the people it was made for', () => {
    const ready = [...starters, ...rivals.map((r) => r.design)];
    const hits = ready.filter((d) => {
      const all = buyers.map((b) => fit(d, b.id));
      return fit(d, d.aim) >= Math.max(...all) - 0.1;
    });
    expect(hits.length / ready.length).toBeGreaterThanOrEqual(0.75);
    // Every group is somebody's favourite customer.
    expect(new Set(hits.map((d) => d.aim)).size).toBe(5);
  });

  it('asks each group about different things, and says why in its own words', () => {
    const phone = template(2016, 'middle');
    const gain = (id: BuyerId, change: (d: PhoneDesign) => PhoneDesign) =>
      fit(change(phone), id) - fit(phone, id);
    const pen = (d: PhoneDesign) => ({ ...d, details: { ...d.details, stylus: true } });
    const socket = (d: PhoneDesign) => ({ ...d, details: { ...d.details, headphone: false } });
    const promise = (d: PhoneDesign) => ({ ...d, software: { support: 4 } });
    expect(gain('creators', pen)).toBeGreaterThan(gain('business', pen));
    expect(gain('students', socket)).toBeLessThan(gain('everyday', socket));
    expect(gain('business', promise)).toBeGreaterThan(gain('business', pen));
    for (const d of [...starters, ...rivals.map((r) => r.design)])
      for (const { id } of buyers) {
        const { tastes } = fullFit(d, id);
        expect(new Set(tastes.map((t) => t.text)).size).toBe(tastes.length);
        for (const { text, effect } of tastes) {
          expect(text).toMatch(/^[A-Z].+\.$/);
          expect(Math.abs(effect)).toBeLessThanOrEqual(1.2);
        }
      }
  });

  it('leaves clear plastic to Students, who save by it, and to nobody who looks closely', () => {
    for (const year of [2007, 2012]) {
      const glass = template(year, 'middle');
      const plastic = { ...glass, display: { ...glass.display, glass: 'acrylic' } };
      const gain = (id: BuyerId) => fit(plastic, id) - fit(glass, id);
      expect(gain('students'), String(year)).toBeGreaterThan(-0.05);
      expect(gain('business'), String(year)).toBeLessThan(-0.05);
      expect(gain('creators'), String(year)).toBeLessThan(-0.2);
    }
  });

  it('is not bothered about the price while a phone can be sold for what a group has', () => {
    const d = template(2007, 'middle');
    expect(fullFit(d, 'everyday').tastes).toEqual([]);
    const dear = fullFit(template(2026, 'top'), 'students').tastes[0]!;
    expect(dear.effect).toBeCloseTo(-1.2, 5);
    expect(dear.text).toMatch(/^It has to sell for \$[\d,]+, and they stop at \$\d+\.$/);
  });

  it('takes half of what a price can cost with the first tenth above a purse', () => {
    const d = template(2007, 'middle');
    const [, most] = marketOf('students', 2007).price;
    const dearerBy = (share: number) =>
      tastesOf(measure(d), (most * (1 + share)) / LEAST_MARKUP).students;
    expect(
      dearerBy(0)
        .map((t) => t.effect)
        .every((effect) => effect > 0),
    ).toBe(true);
    expect(dearerBy(0.1)[0]!.effect).toBeCloseTo(-0.6, 5);
    expect(dearerBy(0.5)[0]!.effect).toBeCloseTo(-1.2, 5);
    expect(dearerBy(3)[0]!.effect).toBeCloseTo(-1.2, 5);
  });

  it('rewards a long promise of support, most of all from Business', () => {
    const phone = template(2016, 'middle');
    const promised = (support: number) => ({ ...phone, software: { support } });
    const extras = [1, 2, 3, 4].map((n) => scoresOf(promised(n)).extras);
    expect(extras).toEqual(extras.toSorted((a, b) => a - b));
    expect(extras[3]! - extras[0]!).toBeGreaterThanOrEqual(8);
    const gain = (id: BuyerId) => fit(promised(4), id) - fit(promised(1), id);
    for (const { id } of buyers.filter((b) => b.id !== 'business'))
      expect(gain('business'), id).toBeGreaterThan(gain(id));
    const costs = [1, 2, 3, 4].map((n) => figures(promised(n)).cost.total);
    expect(costs[3]! - costs[0]!).toBeCloseTo(3, 2);
    const why = figures(promised(4))
      .scores.extras.reasons.map((r) => r.text)
      .join(' ');
    expect(why).toContain('Four years of support');
    expect(why).toContain('Companies');
  });
});
