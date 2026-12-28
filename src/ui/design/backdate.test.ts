import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import { figures } from '../../design/engineering';
import { starters } from '../../design/presets';
import { backdate, tooNewFor } from './backdate';

const phones = [newPhone(), ...starters.filter((s) => s.year >= 2017)];
const YEARS = [2007, 2009, 2012, 2015, 2018, 2021, 2024];

describe('backdate', () => {
  it('leaves one speaker of a pair, and keeps a loud one that was there already', () => {
    const speaking = (speakers: 'stereo' | 'loud') => {
      const d = newPhone();
      return backdate({ ...d, inside: { ...d.inside, speakers } }, { year: 2009 }).inside.speakers;
    };
    expect(speaking('stereo')).toBe('mono');
    expect(speaking('loud')).toBe('loud');
  });
  it.each(phones.map((d) => [d.name, d] as const))('makes %s out of older parts', (_, d) => {
    for (const year of YEARS.filter((y) => y < d.year)) {
      const old = backdate(d, { year });
      expect(old.year).toBe(year);
      expect(
        figures(old)
          .problems.filter((p) => p.level === 'stop')
          .map((p) => `${year} ${p.title}: ${p.detail}`),
      ).toEqual([]);
    }
  });
  it.each(['01-01', '06-15'])('takes only what was out by %s of a year', (day) => {
    for (const d of phones)
      for (const year of YEARS.filter((y) => y <= d.year)) {
        const old = backdate(d, { year, day });
        expect(tooNewFor(old, { year, day }), `${d.name} ${year}`).toEqual([]);
        expect(figures(old).problems.filter((p) => p.level === 'stop')).toEqual([]);
      }
  });
  it('knows which parts nobody had yet', () => {
    const d = newPhone({ year: 2026 });
    expect(tooNewFor(d, { year: 2026 })).toEqual([]);
    expect(tooNewFor(d, { year: 2010 }).length).toBeGreaterThan(
      tooNewFor(d, { year: 2020 }).length,
    );
    expect(tooNewFor(backdate(d, { year: 2010 }), { year: 2010 })).toEqual([]);
  });
  it('leaves alone what was already there', () => {
    const d = newPhone({ year: 2026 });
    const same = backdate(d, { year: 2026 });
    expect(same).toEqual(d);
  });
});
