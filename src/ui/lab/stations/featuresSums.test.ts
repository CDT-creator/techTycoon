import { describe, expect, it } from 'vitest';
import { newPhone } from '../../../design/defaults';
import { figures } from '../../../design/engineering';
import { patch } from '../../design/panel';
import { withButton } from './featuresButton';
import { drawOf, gainsOf, secondsToOpen, timeSpent } from './featuresSums';

const phone = newPhone();

describe('what a feature takes', () => {
  it('is the difference it makes to the whole phone', () => {
    const draw = drawOf(
      patch('details', { stylus: false })(phone),
      patch('details', { stylus: true })(phone),
    );
    expect(draw.space).toBeCloseTo(2.4);
    expect(draw.cost).toBeGreaterThan(4);
    expect(draw.thicker).toBeGreaterThanOrEqual(0);
  });
});

describe('what it is worth to buyers', () => {
  const support = (years: number) => ({ ...phone, software: { support: years } });
  const gain = (id: string) => gainsOf(support(1), support(4)).find((g) => g.buyer.id === id)!.gain;
  it('wins companies first with a long promise', () => {
    expect(gain('business')).toBeGreaterThan(0);
    for (const id of ['students', 'everyday', 'creators', 'power'])
      expect(gain('business')).toBeGreaterThan(gain(id));
  });
  it('is nothing for the same phone', () => {
    expect(gainsOf(phone, phone).every((g) => g.gain === 0)).toBe(true);
  });
});

describe('time at the door', () => {
  it('is longest with a code', () => {
    expect(Math.max(...Object.values(secondsToOpen))).toBe(secondsToOpen.pin);
    expect(timeSpent('pin')).toBe('4 minutes');
    expect(timeSpent('side')).toBe('40 seconds');
  });
});

describe('the front button', () => {
  const stops = (d: typeof phone) =>
    figures(d)
      .problems.filter((p) => p.level === 'stop')
      .map((p) => p.title);
  it('brings the lower border it needs', () => {
    for (const button of ['round', 'pill', 'touch', 'trackball', 'keys'] as const)
      expect(stops(withButton(phone, button))).not.toContain('The front button does not fit');
  });
  it('gives the space back when it goes', () => {
    const back = withButton(withButton(phone, 'round'), 'none');
    expect(back.display.bezelBottom).toBeLessThan(3);
  });
});
