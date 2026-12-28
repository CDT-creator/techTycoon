import { describe, expect, it } from 'vitest';
import { buyers } from '../../design/buyers';
import { ON_SALE } from '../../design/market';
import { YEARS } from '../../design/years';
import { rivalsFor } from './besides';

describe('the two phones beside ours', () => {
  it('are on sale in that year, whoever is buying', () => {
    for (const year of YEARS)
      for (const { id: aim } of buyers) {
        const pair = rivalsFor({ aim, year }).map((r) => r.design);
        expect(new Set(pair.map((d) => d.id)).size, `${aim} ${year}`).toBe(2);
        for (const d of pair) {
          expect(d.year).toBeLessThanOrEqual(year);
          expect(d.year).toBeGreaterThanOrEqual(year - ON_SALE);
        }
      }
  });
  it('depend on who is buying', () => {
    const first = buyers.map(({ id: aim }) => rivalsFor({ aim, year: 2020 })[0]!.design.id);
    expect(new Set(first).size).toBeGreaterThan(1);
  });
});
