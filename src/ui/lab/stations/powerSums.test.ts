import { describe, expect, it } from 'vitest';
import { newPhone } from '../../../design/defaults';
import { figures, measure } from '../../../design/engineering';
import { patch } from '../../design/panel';
import { halfAnHour, largestBattery, minutesToFill, withPort } from './powerSums';

const phone = newPhone();

describe('the battery', () => {
  it('finds the largest one that fits', () => {
    const battery = largestBattery(measure(phone));
    const stops = (mAh: number) =>
      figures(patch('inside', { battery: mAh })(phone))
        .problems.filter((p) => p.level === 'stop')
        .map((p) => p.title);
    expect(stops(battery)).not.toContain('The insides do not fit');
    expect(stops(battery + 100)).toContain('The insides do not fit');
  });
  it('charges as fast as engineering says it does', () => {
    for (const charge of [25, 45, 65, 120]) {
      const d = patch('inside', { charge })(phone);
      const said = figures(d).scores.battery.reasons.map((r) => r.text);
      const minutes = Math.max(5, Math.round(minutesToFill(d.inside.battery, charge) / 5) * 5);
      expect(
        said.some((text) => text.includes(`about ${minutes} minutes`)),
        `${charge} W`,
      ).toBe(true);
    }
  });
  it('fills nothing without a cable and everything with the fastest', () => {
    expect(halfAnHour(4600, 0)).toBe(0);
    expect(halfAnHour(4600, 240)).toBe(1);
  });
});

describe('another port', () => {
  const fast = patch('inside', { charge: 45 })(phone);
  it('turns the charging down to what its plug can carry', () => {
    const thin = withPort('mini')(fast);
    expect(thin.inside.charge).toBe(5);
    expect(figures(thin).problems.map((p) => p.title)).not.toContain(
      'The plug cannot carry that much',
    );
  });
  it('leaves it alone where it fits', () => {
    expect(withPort('reversible')(fast).inside.charge).toBe(45);
  });
});
