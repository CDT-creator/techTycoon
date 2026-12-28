import { describe, expect, it } from 'vitest';
import { catalog, pick } from '../../../design/catalog';
import { newPhone } from '../../../design/defaults';
import { figures } from '../../../design/engineering';
import { screenBox } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { patch } from '../../design/panel';
import { borderLimits, mostCurve, panelShare, withPanel } from './displayRules';

const phone = newPhone();
const panel = (id: string) => pick(catalog.panels, id);
const stops = (d: PhoneDesign) =>
  figures(d)
    .problems.filter((p) => p.level === 'stop')
    .map((p) => p.title);

describe('another panel', () => {
  it('lowers speed and brightness to what it can do', () => {
    const slow = withPanel(phone.display, panel('lcdBasic'), { year: 2026 });
    expect(slow).toMatchObject({ refresh: 60, brightness: 300 });
    expect(stops(patch('display', slow)(phone))).not.toContain('The screen cannot run that fast');
  });
  it('stays at the limit when it was there, and otherwise as it was', () => {
    const at = { ...phone.display, refresh: 120, brightness: 1800 };
    expect(withPanel(at, panel('oledClear'), { year: 2026 })).toMatchObject({
      refresh: 165,
      brightness: 6000,
    });
    const below = { ...phone.display, refresh: 90, brightness: 900 };
    expect(withPanel(below, panel('oledClear'), { year: 2026 })).toMatchObject({
      refresh: 90,
      brightness: 900,
    });
  });
});

describe('the panel in use', () => {
  it('shows what it makes up of the cost, whatever the size of the screen', () => {
    const cost = (d: PhoneDesign) => figures(d).cost.total;
    const wide = patch('body', { width: 82, height: 170 })(phone);
    for (const d of [phone, wide]) {
      const other = patch('display', { panel: 'lcdBasic' })(d);
      expect(panelShare(d) - panelShare(other)).toBeCloseTo(cost(d) - cost(other), 1);
    }
    expect(panelShare(wide)).toBeGreaterThan(panelShare(phone));
  });
});

describe('the edges', () => {
  it('may be as soft on a stiff panel as engineering allows', () => {
    const stiff = patch('display', { panel: 'lcdFast' })(phone);
    const most = mostCurve(stiff);
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(1);
    const bent = (curve: number) => stops(patch('display', { curve })(stiff));
    expect(bent(most)).not.toContain('This screen cannot bend');
    expect(bent(most + 0.05)).toContain('This screen cannot bend');
  });
});

describe('the borders', () => {
  it('come out as wide as the frame makes them', () => {
    const { frame } = borderLimits(patch('body', { profile: 'round', thickness: 12 })(phone));
    const round = patch('body', { profile: 'round', thickness: 12 })(phone);
    const asked = (bezelSide: number) => {
      const d = patch('display', { bezelSide })(round);
      return (d.body.width - screenBox(d).width) / 2;
    };
    expect(asked(1)).toBeGreaterThan(1);
    expect(Math.abs(asked(1) - frame)).toBeLessThan(0.1);
    expect(asked(frame + 1)).toBeCloseTo(frame + 1);
  });
  it('can be as thin as the factory says, and no thinner', () => {
    const { factory } = borderLimits(phone);
    const thin = patch('display', factory)(phone);
    expect(stops(thin)).not.toContain('The borders are too thin');
    const thinner = patch('display', { ...factory, bezelSide: factory.bezelSide - 0.2 })(phone);
    expect(stops(thinner)).toContain('The borders are too thin');
  });
});
