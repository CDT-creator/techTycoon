import { describe, expect, it } from 'vitest';
import { buyers } from '../../design/buyers';
import { isOnSale } from '../../design/shops';
import { YEARS } from '../../design/years';
import { rivalsFor } from './besides';

describe('the two phones beside ours', () => {
  it('are on sale in that year, whoever is buying', () => {
    for (const year of YEARS)
      for (const { id: aim } of buyers) {
        const pair = rivalsFor({ aim, year }).map((r) => r.design);
        expect(new Set(pair.map((d) => d.id)).size, `${aim} ${year}`).toBe(2);
        for (const d of pair) expect(isOnSale(d, { year }), d.name).toBe(true);
      }
  });
  it('come and go on their days', () => {
    const on = (day: string) =>
      rivalsFor({ aim: 'creators', year: 2009, day }).map((r) => r.design.name);
    expect(on('07-14')).not.toContain('Eighteen');
    expect(on('07-15')).toContain('Eighteen');
  });
  it('depend on who is buying', () => {
    const first = buyers.map(({ id: aim }) => rivalsFor({ aim, year: 2020 })[0]!.design.id);
    expect(new Set(first).size).toBeGreaterThan(1);
  });
});
