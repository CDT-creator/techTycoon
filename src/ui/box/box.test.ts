import { describe, expect, it } from 'vitest';
import { catalog } from '../../design/catalog';
import { newPhone } from '../../design/defaults';
import { figures } from '../../design/engineering';
import { starters } from '../../design/presets';
import type { BoxStyle, PhoneDesign } from '../../design/types';
import type { UnboxStage } from '../../three/box/timeline';
import { expectations, habitOf, has, toggleItem } from './expected';
import { boxFacts, boxWeight, gapAt, perPallet, showSize, showVolume, showWeight } from './facts';
import { lookOf, looksFor, surprise, wear } from './looks';
import { captionOf, posterLines } from './unbox/captions';

const YEARS = Array.from({ length: 20 }, (_, i) => 2007 + i);
const STYLES: BoxStyle[] = ['lid', 'magnetic', 'sleeve', 'drawer', 'slim', 'tube'];
const phone = (box: Partial<PhoneDesign['box']> = {}, over: Partial<PhoneDesign> = {}) => {
  const d = newPhone(over);
  return { ...d, box: { ...d.box, ...box } };
};

describe('box figures', () => {
  it('weighs an empty box like a real one', () => {
    for (const style of STYLES) {
      const grams = boxWeight(phone({ style, contents: [] }));
      expect(grams, style).toBeGreaterThan(15);
      expect(grams, style).toBeLessThan(260);
    }
    const weigh = (style: BoxStyle) => boxWeight(phone({ style }));
    expect(weigh('magnetic')).toBeGreaterThan(weigh('lid'));
    expect(weigh('slim')).toBeLessThan(weigh('lid') / 2);
  });

  it('counts the phone, the things in the box and the box itself', () => {
    const bare = phone({ contents: [] });
    const full = phone({ contents: ['cable', 'charger'] });
    const weigh = (d: PhoneDesign) => boxFacts(d, figures(d)).weight;
    expect(weigh(bare)).toBeGreaterThan(figures(bare).weight);
    expect(weigh(full) - weigh(bare)).toBeGreaterThanOrEqual(22 + 45);
  });

  it('takes its cost from the engineering figures', () => {
    const d = phone({ contents: ['cable'] });
    const more = phone({ contents: ['cable', 'charger'] });
    const cost = (x: PhoneDesign) => boxFacts(x, figures(x)).cost;
    expect(cost(d)).toBeGreaterThan(1);
    // The charger itself, and the deeper box it needs on the lorry.
    expect(cost(more) - cost(d)).toBeGreaterThan(2);
    expect(cost(more) - cost(d)).toBeLessThan(3);
  });

  it('gives more room and fewer boxes to a pallet as the slider goes up', () => {
    for (const style of STYLES) {
      const d = phone({ style });
      expect(gapAt(d, 1)).toBeGreaterThan(gapAt(d, 0));
      const stacked = (room: number) => {
        const x = phone({ style, room });
        return perPallet(boxFacts(x, figures(x)).size);
      };
      expect(stacked(0)).toBeGreaterThan(stacked(1));
    }
  });

  it('writes sizes and weights in both kinds of unit', () => {
    expect(showSize({ w: 9, h: 17.25, d: 4 }, 'metric')).toBe('17.3 × 9.0 × 4.0 cm');
    expect(showSize({ w: 2.54, h: 5.08, d: 2.54 }, 'imperial')).toBe('2.0 × 1.0 × 1.0 in');
    expect(showWeight(283.5, 'imperial')).toBe('10.0 oz');
    expect(showVolume(163.9, 'imperial')).toBe('10 in³');
    expect(showVolume(163.9, 'metric')).toBe('164 cm³');
  });
});

describe('what buyers expect', () => {
  const must = (d: PhoneDesign) => expectations(d).filter((e) => e.weight === 'must');

  it('agrees with the engineering about chargers in every year', () => {
    for (const year of YEARS) {
      const d = phone({ contents: ['cable'] }, { year });
      const marked = figures(d).scores.extras.reasons.some((r) => r.text.includes('no charger'));
      const missing = must(d).some((e) => e.id === 'charger' && !has(d, e));
      expect(missing, `${year}`).toBe(marked);
    }
  });

  it('only suggests things that exist in that year', () => {
    for (const year of YEARS)
      for (const e of expectations(phone({}, { year }))) {
        const item = catalog.boxItems.find((i) => i.id === e.any[0]);
        expect(item, e.id).toBeDefined();
        expect(item!.year, `${e.id} in ${year}`).toBeLessThanOrEqual(year);
      }
  });

  it('is met by the starting designs in what matters', () => {
    for (const d of starters.filter((s) => s.box.contents.length > 2))
      for (const e of must(d)) expect(has(d, e), `${d.name}: ${e.id}`).toBe(true);
  });

  it('says something about every year', () => {
    const said = new Set(YEARS.map(habitOf));
    expect(said.size).toBeGreaterThan(3);
  });

  it('swaps a plain cable for a braided one instead of packing both', () => {
    expect(toggleItem(['guide', 'cable'], 'cableBraided')).toEqual(['guide', 'cableBraided']);
    expect(toggleItem(['guide', 'cable'], 'cable')).toEqual(['guide']);
    expect(toggleItem(['guide'], 'chargerFast')).toEqual(['guide', 'chargerFast']);
  });
});

describe('ready-made looks', () => {
  const company = { founder: 'Ada', name: 'Harbour', logo: 'orbit', colour: '#2255aa' } as const;

  it('keeps the words and the contents, and can be recognised afterwards', () => {
    const d = phone({ message: 'Mine.', sideText: 'Hi', contents: ['poster'] });
    for (const look of looksFor(d, company)) {
      const box = wear(d.box, look.dress);
      expect(box).toMatchObject({ message: 'Mine.', sideText: 'Hi', contents: ['poster'] });
      expect(lookOf(box, looksFor(d, company))).toBe(look.id);
      expect(lookOf({ ...box, colour: '#123456' }, looksFor(d, company))).toBeUndefined();
    }
  });

  it('never asks for something from a later year', () => {
    for (const { parts, dress } of looksFor(phone(), company)) {
      const year = Math.max(2022, ...parts.map((p) => p.year));
      const d = phone(dress, { year });
      expect(figures(d).problems.filter((p) => p.group === 'box' && p.level === 'stop')).toEqual(
        [],
      );
    }
    let seed = 1;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) {
      const year = 2007 + (i % 20);
      const { style, stock, tray } = surprise({ year }, next);
      const late = figures({ ...phone({ style, stock, tray, contents: [] }), year }).problems;
      expect(late.find((p) => p.level === 'stop' && p.group === 'box')).toBeUndefined();
    }
  });
});

describe('unboxing', () => {
  const stages: UnboxStage[] = ['sealed', 'opening', 'reveal', 'turn', 'wake', 'done'];

  it('says something short and complete at every stage of every starting design', () => {
    for (const d of starters)
      for (const stage of stages) {
        const caption = captionOf(stage, d);
        if (!caption) continue;
        const text = `${caption.line} ${caption.detail ?? ''}`;
        expect(text, d.name).not.toMatch(/undefined|NaN|null/);
        expect(caption.line.length, text).toBeLessThan(64);
      }
  });

  it('quotes the lid, or talks about the tray when it is plain', () => {
    expect(captionOf('reveal', phone({ message: 'Hello.' }))?.line).toBe('“Hello.”');
    expect(captionOf('reveal', phone({ message: ' ', tray: 'velvet' }))?.line).toBe(
      'Laid in velvet.',
    );
  });

  it('says what the back is like once', () => {
    const turn = (back: Partial<PhoneDesign['back']>) => {
      const d = newPhone();
      return captionOf('turn', { ...d, back: { ...d.back, ...back } })?.line;
    };
    expect(turn({ material: 'polycarbonate', finish: 'matte' })).toBe('Matte plastic.');
    expect(turn({ material: 'plasticGloss', finish: 'gloss' })).toBe('Glossy plastic.');
    expect(turn({ material: 'glass', finish: 'gloss' })).toBe('Glossy glass.');
    expect(turn({ material: 'cork', finish: 'matte' })).toBe('Cork.');
    for (const { id, finishes } of catalog.backs)
      for (const finish of finishes)
        expect(turn({ material: id, finish })).not.toMatch(/(matte|gloss).*(matte|gloss)/i);
  });

  it('breaks a name into lines of similar length', () => {
    expect(posterLines('Lantern')).toEqual(['Lantern']);
    expect(posterLines('Model One')).toEqual(['Model', 'One']);
    expect(posterLines('A Very Long Name Indeed')).toEqual(['A Very', 'Long Name', 'Indeed']);
    expect(posterLines('One Two Three Four Five').length).toBe(3);
  });
});
