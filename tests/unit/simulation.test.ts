import { describe, it, expect, beforeEach } from 'vitest';
import { State } from '../../src/state';
import { sweetSpot, dailyVelocity, produceDay, sellDay, nextDay, searchEmployees } from '../../src/simulation';
import { createBatch } from '../../src/features/assembly';
import { Config } from '../../src/config';

describe('simulation', () => {
  let state: State;
  beforeEach(() => {
    state = new State();
  });

  it('sweetSpot scales with quality', () => {
    const band1 = sweetSpot(5, state);
    const band2 = sweetSpot(10, state);
    expect(band2.mid).toBeGreaterThan(band1.mid);
  });

  it('dailyVelocity penalises price far above sweet spot', () => {
    // Create a sample batch with quality 5 and high price
    const batch = { id: 'b', device: 'pc', name: '', quality: 5, price: 2000, units: 100, unitsRemaining: 100 };
    const vLow = dailyVelocity(batch, state);
    // price near sweet spot
    const band = sweetSpot(5, state);
    batch.price = band.mid;
    const vMid = dailyVelocity(batch, state);
    expect(vMid).toBeGreaterThan(vLow);
  });

  it('sellDay reduces units and increases money', () => {
    // Add a batch on sale
    const batch = { id: 'b', device: 'pc', name: '', quality: 5, price: 100, units: 100, unitsRemaining: 100 };
    state.batches.push(batch);
    const oldMoney = state.money;
    const result = sellDay(state);
    expect(state.money).toBeGreaterThan(oldMoney);
    expect(result.units).toBeGreaterThan(0);
    expect(batch.unitsRemaining).toBeLessThan(100);
  });

  it('produceDay advances production and moves to sale when done', () => {
    // prepare a production batch with small units so it finishes in one day
    const pb = { id: 'p1', device: 'pc', name: '', quality: 6, price: 500, units: 1, unitsDone: 0, goodUnits: 0 };
    state.inProduction.push(pb);
    produceDay(state);
    // after production the batch should move to on sale
    expect(state.inProduction.length).toBe(0);
    expect(state.batches.length).toBe(1);
    const onSale = state.batches[0];
    expect(onSale.unitsRemaining).toBeGreaterThan(0);
  });

  it('searchEmployees spends budget and yields candidates', () => {
    const budget = 10000;
    const oldMoney = state.money;
    searchEmployees(state, budget);
    expect(state.money).toBe(oldMoney - budget);
    expect(state.employeeCandidates.length).toBe(3);
  });

  it('records log entries and reviews when a batch sells out', () => {
    state.batches.push({ id: 'b', device: 'pc', name: '', quality: 5, price: 250, units: 1, unitsRemaining: 1 });
    sellDay(state);
    expect(state.reviews).toHaveLength(1);
    state.logEntry('hello');
    expect(state.log).toEqual(['[Day 1] hello']);
  });

  it('nextDay triggers weekly events every 7 days', () => {
    let weeklyCount = 0;
    for (let i = 0; i < Config.weekLength * 2; i++) {
      const { weekly } = nextDay(state);
      if (weekly) weeklyCount++;
    }
    expect(weeklyCount).toBeGreaterThanOrEqual(2);
  });
});