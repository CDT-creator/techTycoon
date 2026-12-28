import { describe, expect, it } from 'vitest';
import type { Hex } from '../../design/types';
import { arrange, type Choice, sortsFor } from './arrange';
import { chroma, contrast, hexToHsv, hsvToHex, isDull, onColour, parseHex } from './colour';
import { changes, exact, measure, money, signed, snapTo } from './format';
import { nextInGroup } from './group';
import { landing, nextStop, resist, sheetStops, speedOf, spring, tame } from './snap';

describe('numbers', () => {
  it('writes money for reading', () => {
    expect([4.2, 312.4, 1240, 2_400_000, 3e9, 0].map(money)).toEqual([
      '$4.20',
      '$312.40',
      '$1,240',
      '$2.4m',
      '$3bn',
      '$0.00',
    ]);
    expect(money(-4.2)).toBe('−$4.20');
    expect(money(-0.001)).toBe('$0.00');
    expect([498_449_10, -23_706_90, 0].map(exact)).toEqual(['$498,449.10', '−$23,706.90', '$0.00']);
  });
  it('signs a difference unless it rounds to nothing', () => {
    expect(signed(4.2, money)).toBe('+$4.20');
    expect(signed(-6, (n) => `${n} g`)).toBe('−6 g');
    expect(signed(-0.001, money)).toBe('$0.00');
    expect(signed(0)).toBe('0');
  });
  it('snaps to steps without rounding dust', () => {
    expect(snapTo(7.94, 5.5, 14, 0.1)).toBe(7.9);
    expect(snapTo(0.1 + 0.2, 0, 1, 0.1)).toBe(0.3);
    expect(snapTo(99, 0, 10, 3)).toBe(10);
  });
  it('shows as many decimals as the step has', () => {
    expect(measure(5000, 50, 'mAh')).toBe('5,000\u00a0mAh');
    expect(measure(8, 0.1, 'mm')).toBe('8.0\u00a0mm');
    expect(measure(40, 1, '%')).toBe('40%');
  });
  it('lists only the figures that moved', () => {
    expect(changes({ cost: 10, weight: 200 }, { cost: 14, weight: 200, heat: 3 })).toEqual({
      cost: 4,
    });
  });
});

describe('colours', () => {
  it('reads codes the way people type them', () => {
    expect(['#F26', 'f2663c', ' #F2663C ', '#12', 'red'].map(parseHex)).toEqual([
      '#ff2266',
      '#f2663c',
      '#f2663c',
      null,
      null,
    ]);
  });
  it('comes back unchanged from hue, saturation and value', () => {
    const list: Hex[] = [
      '#f2663c',
      '#000000',
      '#ffffff',
      '#1c2a5e',
      '#3d6b5c',
      '#7f7f7f',
      '#ff00ff',
    ];
    expect(list.map((c) => hsvToHex(hexToHsv(c)))).toEqual(list);
  });
  it('puts readable text on any company colour', () => {
    expect(onColour('#f7e88a')).toBe('#17181a');
    expect(onColour('#1c2a5e')).toBe('#ffffff');
    for (let h = 0; h < 360; h += 5)
      for (const s of [0, 0.5, 1])
        for (const v of [0.2, 0.5, 0.8, 1]) {
          const hex = hsvToHex({ h, s, v });
          expect(contrast(hex, onColour(hex))).toBeGreaterThan(4.1);
        }
  });
  it('measures how much colour there is, whatever the brightness', () => {
    expect(chroma('#ffffff')).toBeCloseTo(0, 3);
    expect(chroma('#7f7f7f')).toBeCloseTo(0, 3);
    // As the browser gives it for oklch(from #ff0000 l c h).
    expect(chroma('#ff0000')).toBeCloseTo(0.2577, 3);
  });
  it('knows the colours in which a button would look switched off', () => {
    const dull: Hex[] = ['#111111', '#222326', '#414449', '#888d94'];
    const alive: Hex[] = ['#eeebe4', '#ffffff', '#f2663c', '#15254b', '#6b4433', '#a9bd8e'];
    expect(dull.map(isDull)).toEqual(dull.map(() => true));
    expect(alive.map(isDull)).toEqual(alive.map(() => false));
  });
});

describe('option cards', () => {
  const list: Choice[] = [
    { id: 'old', name: 'Old', year: 2008, cost: 5 },
    { id: 'far', name: 'Far', year: 2024, cost: 1 },
    { id: 'near', name: 'Near', year: 2019, cost: 9 },
    { id: 'new', name: 'New', year: 2015, cost: 2 },
    { id: 'soon', name: 'Soon', year: 2016, on: '09-16', cost: 3 },
  ];
  const base = { shelves: { year: 2016, day: '09-15' }, chosen: new Set(['old']) };
  const ids = (a: Partial<typeof base> & { sort?: ReturnType<typeof sortsFor>[number] }) =>
    arrange(list, { ...base, ...a }).flatMap((s) => s.options.map((o) => o.id));

  it('leaves out what a later day brings', () => {
    expect(ids({})).toEqual(['old', 'new']);
    expect(ids({ shelves: { year: 2016, day: '09-16' } })).toEqual(['old', 'new', 'soon']);
  });
  it('never hides the one in use', () => {
    expect(ids({ chosen: new Set(['far']) })).toEqual(['old', 'far', 'new']);
  });
  it('sorts by cost and by the day it came', () => {
    const [cost, year] = sortsFor(list);
    expect(ids({ sort: cost })).toEqual(['new', 'old']);
    const late = { year: 2026, day: '01-01' };
    expect(ids({ sort: year, shelves: late })).toEqual(['far', 'near', 'soon', 'new', 'old']);
    expect(sortsFor([list[0]!])).toEqual([]);
  });
  it('drops the sections once sorted', () => {
    const section = (o: Choice) => (o.cost! > 4 ? 'Dear' : 'Cheap');
    expect(arrange(list, { ...base, section }).map((s) => s.title)).toEqual(['Dear', 'Cheap']);
    expect(arrange(list, { ...base, section, sort: sortsFor(list)[0] })).toHaveLength(1);
  });
});

describe('arrow keys', () => {
  // Three across, five cards.
  const cards = [0, 1, 2, 3, 4].map((i) => ({
    left: (i % 3) * 100,
    top: Math.floor(i / 3) * 80,
    width: 90,
  }));
  it('follow the rows', () => {
    expect(nextInGroup(cards, 1, 'ArrowDown')).toBe(4);
    expect(nextInGroup(cards, 2, 'ArrowDown')).toBe(4);
    expect(nextInGroup(cards, 3, 'ArrowUp')).toBe(0);
    expect(nextInGroup(cards, 0, 'ArrowUp')).toBeNull();
    expect(nextInGroup(cards, 4, 'ArrowRight')).toBe(0);
  });
  it('move along a single row either way', () => {
    expect(nextInGroup(cards.slice(0, 3), 0, 'ArrowDown')).toBe(1);
    expect(nextInGroup(cards.slice(0, 3), 0, 'ArrowUp')).toBe(2);
  });
});

describe('sheet', () => {
  const stops = sheetStops(844, 105, 0.5, 72);
  it('keeps the stops in order on any screen', () => {
    expect(stops).toEqual({ peek: 105, half: 422, full: 772 });
    expect(sheetStops(160, 105, 0.5, 72)).toEqual({ peek: 105, half: 105, full: 105 });
  });
  it('settles at the nearest stop when let go gently', () => {
    expect(landing(450, 0, stops)).toBe('half');
    expect(landing(640, 0, stops)).toBe('full');
    expect(landing(200, -100, stops)).toBe('peek');
  });
  it('a flick always reaches the next stop', () => {
    expect(landing(440, 700, stops)).toBe('full');
    expect(landing(410, -700, stops)).toBe('peek');
    expect(landing(780, 700, stops)).toBe('full');
  });
  it('steps over stops of equal height', () => {
    expect(nextStop('peek', 1, stops)).toBe('half');
    expect(nextStop('peek', 1, { peek: 100, half: 100, full: 300 })).toBe('full');
    expect(nextStop('full', 1, stops)).toBe('full');
  });
  it('gives a little past the ends', () => {
    expect(resist(300, 100, 700)).toBe(300);
    expect(resist(800, 100, 700)).toBeGreaterThan(700);
    expect(resist(5000, 100, 700)).toBeLessThan(740);
  });
  it('forgets the speed of a finger that stopped', () => {
    const swipe = [0, 16, 32, 48].map((t) => ({ y: 500 - t, t }));
    expect(speedOf(swipe, 50)).toBeCloseTo(1000);
    expect(speedOf(swipe, 400)).toBe(0);
  });
  it('catches the hardest throw close to the stop', () => {
    let m = { at: 760, velocity: tame(9000, 12) };
    let top = 0;
    for (let i = 0; i < 60; i++) top = Math.max(top, (m = spring(m, 772, 1 / 60)).at);
    expect(top).toBeLessThan(785);
  });
  it('comes to rest whatever the frame rate', () => {
    for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
      let m = { at: 105, velocity: 1200 };
      for (let t = 0; t < 1; t += dt) m = spring(m, 422, dt);
      expect(m.at).toBeCloseTo(422, 0);
      expect(Math.abs(m.velocity)).toBeLessThan(5);
    }
  });
});
