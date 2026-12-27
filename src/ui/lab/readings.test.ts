import { describe, expect, it } from 'vitest';
import { template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { unitsFor } from '../design/units';
import { effectsOf } from './effects';
import { readingsOf, sayChange } from './readings';

const phone = template(2020, 'middle');
const metric = unitsFor('metric');
const withBattery = (battery: number): PhoneDesign => ({
  ...phone,
  inside: { ...phone.inside, battery },
});
const said = (to: PhoneDesign) => sayChange(readingsOf(phone, metric), readingsOf(to, metric));

describe('a change put into words', () => {
  it('names only the figures that moved', () => {
    const words = said(withBattery(phone.inside.battery + 250));
    expect(words).toMatch(/\d more hours of use/);
    expect(words).toMatch(/heavier/);
    expect(words).toMatch(/dearer to make/);
    expect(words).not.toMatch(/warmer|cooler|thicker|thinner/);
  });
  it('says when the phone can no longer be built', () => {
    expect(said(withBattery(9000))).toMatch(/The insides no longer fit\./);
  });
  it('counts one degree as one degree', () => {
    const heat = readingsOf(phone, metric).find((r) => r.id === 'heat')!;
    expect(heat.said(-1)).toBe('1\u00a0degree cooler');
    expect(heat.said(2.2)).toBe('2\u00a0degrees warmer');
  });
  it('never writes a change that reads as nothing', () => {
    const weight = readingsOf(phone, unitsFor('imperial')).find((r) => r.id === 'weight')!;
    expect(weight.change(1)).toBe('+0.04\u00a0oz');
    expect(weight.change(-30)).toBe('−1.1\u00a0oz');
  });
  it('has nothing to say about nothing', () => {
    expect(said({ ...phone, name: 'Another name' })).toBe('');
  });
});

describe('the space inside', () => {
  const space = (d: PhoneDesign) => readingsOf(d, metric).find((r) => r.id === 'space')!;
  it('is told in tenths once it gets tight, so no two equal figures disagree', () => {
    const over = space(withBattery(9000));
    expect(over.over).toBe(true);
    expect(over.text).toMatch(/\.\d$/);
    expect(over.unit).toMatch(/\.\d cm³$/);
  });
});

describe('what a choice gives and takes', () => {
  it('is at most one of each, the greatest first', () => {
    const [gain, loss, more] = effectsOf(phone, withBattery(phone.inside.battery + 1500));
    expect(gain?.good).toBe(true);
    expect(loss?.good).toBe(false);
    expect(more).toBeUndefined();
  });
  it('counts in the units the player reads', () => {
    const heavier = () => effectsOf(phone, withBattery(9000)).map((e) => e.text);
    expect(heavier().join()).toMatch(/\d\u00a0g/);
    useGame.getState().setSettings({ units: 'imperial' });
    expect(heavier().join()).toMatch(/\d\u00a0oz/);
    useGame.getState().setSettings({ units: 'metric' });
  });
  it('leaves out what nobody would notice', () => {
    expect(effectsOf(phone, withBattery(phone.inside.battery + 50))).toEqual([]);
  });
});
