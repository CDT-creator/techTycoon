import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog, pick } from '../../design/catalog';
import { newPhone } from '../../design/defaults';
import { figures, measure } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { patch } from './panel';
import { lensRoom, missingKind, moved, tooDeep } from './panels/CamerasPanel';
import { withButton } from './panels/DetailsPanel';
import {
  chipLists,
  halfAnHour,
  largestBattery,
  minutesToFill,
  withChip,
} from './panels/InsidePanel';
import { mostCurve, withPanel } from './panels/ScreenPanel';
import { contrastIn, detailOf, framing, newStop, SHORT, verdict } from './pictures/parts';

const phone = newPhone();
const stops = (d: PhoneDesign) => figures(d).problems.filter((p) => p.level === 'stop');
const titles = (d: PhoneDesign) => stops(d).map((p) => p.title);

describe('lenses', () => {
  it('moves one lens and keeps the others in order', () => {
    expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });

  it('agrees with engineering about which lenses are too deep', () => {
    const room = lensRoom(measure(phone));
    for (const lens of catalog.lenses) {
      const fitted = patch('camera', { lenses: [lens.id, 'ultra12'] })(phone);
      expect(titles(fitted).includes('The camera is too deep'), lens.name).toBe(
        tooDeep(lens, room) > 0,
      );
    }
  });

  it('suggests what a phone has least of', () => {
    const of = (...types: ('wide' | 'ultrawide' | 'periscope' | 'macro')[]) =>
      missingKind(types.map((type) => ({ type })));
    expect(of('ultrawide')).toBe('wide');
    expect(of('wide')).toBe('ultrawide');
    expect(of('wide', 'ultrawide')).toBe('tele');
    expect(of('wide', 'ultrawide', 'periscope')).toBe('macro');
  });

  it('frames a sample picture by its zoom', () => {
    expect(framing(1)).toMatchObject({ width: 100, x: 0 });
    expect(framing(0.5)).toMatchObject({ width: 200, x: 0 });
    expect(framing(10).width).toBe(10);
    // The keeper on the lighthouse is what a long lens finds.
    expect(Math.abs(framing(10).x - 14.5)).toBeLessThan(1);
    expect(detailOf(20)).toBeLessThan(detailOf(60));
  });
});

describe('screen', () => {
  const panel = (id: string) => pick(catalog.panels, id);
  it('lowers speed and brightness to what a panel can do', () => {
    const slow = withPanel(phone.display, panel('lcdBasic'), 2026);
    expect(slow).toMatchObject({ refresh: 60, brightness: 300 });
    expect(titles(patch('display', slow)(phone))).not.toContain('The screen cannot run that fast');
  });
  it('stays at the limit when it was there, and otherwise as it was', () => {
    const at = { ...phone.display, refresh: 120, brightness: 1800 };
    expect(withPanel(at, panel('oledClear'), 2026)).toMatchObject({
      refresh: 165,
      brightness: 6000,
    });
    const below = { ...phone.display, refresh: 90, brightness: 900 };
    expect(withPanel(below, panel('oledClear'), 2026)).toMatchObject({
      refresh: 90,
      brightness: 900,
    });
  });
  it('lets a stiff panel have as soft an edge as engineering allows', () => {
    const stiff = patch('display', { panel: 'lcdFast' })(phone);
    const most = mostCurve(stiff);
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(1);
    const bent = (curve: number) => titles(patch('display', { curve })(stiff));
    expect(bent(most)).not.toContain('This screen cannot bend');
    expect(bent(most + 0.05)).toContain('This screen cannot bend');
  });
  it('is harder to read in the sun, and easier through better glass', () => {
    expect(contrastIn(1600, 400, 'tempered3')).toBeGreaterThan(contrastIn(1600, 1e5, 'tempered3'));
    expect(contrastIn(1600, 1e5, 'clearCoat')).toBeGreaterThan(contrastIn(1600, 1e5, 'tempered3'));
  });
});

describe('details', () => {
  it('makes the lower border as tall as each front button needs', () => {
    for (const button of ['round', 'pill', 'touch', 'trackball', 'keys'] as const)
      expect(titles(withButton(phone, button))).not.toContain('The front button does not fit');
  });
  it('gives the space back when the button goes', () => {
    const back = withButton(withButton(phone, 'round'), 'none');
    expect(back.display.bezelBottom).toBeLessThan(3);
  });
});

describe('inside', () => {
  const filter = { year: 2015, tier: 'flagship', maker: '', chosen: 'vela3' } as const;
  it('shows recent chips first, newest at the top', () => {
    const { current, older, later } = chipLists(catalog.chips, filter);
    expect(current[0]!.year).toBe(2015);
    expect(current.every((c) => c.year > 2011 && c.year <= 2015)).toBe(true);
    expect(older.every((c) => c.year <= 2011)).toBe(true);
    expect(later.length).toBeGreaterThan(0);
    expect(later.every((c) => c.year > 2015)).toBe(true);
  });
  it('never hides the chip in use for being old', () => {
    const { current, older } = chipLists(catalog.chips, { ...filter, chosen: 'vela1' });
    expect(current.map((c) => c.id)).toContain('vela1');
    expect(older.map((c) => c.id)).not.toContain('vela1');
  });
  it('takes out memory a chip cannot use', () => {
    const minnow = pick(catalog.chips, 'minnow6');
    expect(withChip(phone.inside, minnow)).toEqual({ chip: 'minnow6', ram: 4 });
  });
  it('finds the largest battery that fits', () => {
    const battery = largestBattery(measure(phone));
    const filled = (mAh: number) => titles(patch('inside', { battery: mAh })(phone));
    expect(filled(battery)).not.toContain('The insides do not fit');
    expect(filled(battery + 100)).toContain('The insides do not fit');
  });
  it('charges as fast as engineering says it does', () => {
    for (const charge of [25, 45, 65, 120]) {
      const d = patch('inside', { charge })(phone);
      const said = figures(d).scores.battery.reasons.map((r) => r.text);
      const minutes = Math.max(5, Math.round(minutesToFill(4600, charge) / 5) * 5);
      expect(
        said.some((text) => text.includes(`about ${minutes} minutes`)),
        `${charge} W`,
      ).toBe(true);
    }
    expect(halfAnHour(4600, 0)).toBe(0);
    expect(halfAnHour(4600, 240)).toBe(1);
  });
});

describe('what stands in the way', () => {
  it('uses titles that engineering still gives', () => {
    const source = readFileSync('src/design/engineering.ts', 'utf8');
    for (const title of Object.keys(SHORT)) expect(source).toContain(`'${title}'`);
  });
  it('rules out a choice whose only remedy is another choice', () => {
    const stiff = patch('display', { panel: 'lcdFast' })(phone);
    const hide = patch('display', { cutout: 'under' });
    expect(verdict(stiff, hide, (d) => d.display.cutout)).toEqual({
      blocked: 'Needs a flexible OLED',
    });
    expect(verdict(phone, hide, (d) => d.display.cutout)).toEqual({});
  });
  it('only warns when something else can give way', () => {
    const tall = verdict(phone, patch('details', { port: 'mini' }), (d) => d.details.port);
    const thin = patch('body', { thickness: 6 })(phone);
    const mini = verdict(thin, patch('details', { port: 'mini' }), (d) => d.details.port);
    expect(tall).toEqual({});
    expect(mini.blocked).toBeUndefined();
    expect(mini.tag).toBeDefined();
  });
  it('leaves arrival dates to the cards', () => {
    expect(titles({ ...phone, year: 2010 })).toContain('Not invented yet');
    expect(newStop(phone, (d) => ({ ...d, year: 2010 }))?.title).not.toBe('Not invented yet');
  });
});
