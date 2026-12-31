import { describe, expect, it, vi } from 'vitest';
import { useGame } from '../../state/store';
import { changeCompany, travel } from './act';
import { copyForTests, isTest } from '../../state/dev';
import { skip } from './run/days';
import { caughtLying } from './run/luck';
import { launchWith } from './run/score';
import { withCash } from './run/stock';
import { jump } from './run/stops';

vi.mock('../../audio', () => ({ sound: () => {} }));

const get = useGame.getState;
const everything = [
  () => changeCompany((b) => withCash(b, 1e10)),
  () => changeCompany((b) => ({ ...b, fans: 77 })),
  () => travel('a week', (from) => skip(from, 7)),
  () => travel('the lab', (from) => jump(from, 'lab')),
  () => travel('a score', (from) => launchWith(from, 6)),
  () => travel('a lie', caughtLying),
];

describe('dev mode', () => {
  it('changes nothing in a real company, and everything in its copy', () => {
    get().found({ founder: 'Ada', name: 'Northwind', logo: 'orbit', colour: '#f2663c' });
    get().openBusiness(2007);
    const { business, designs, diary } = get();
    const copies = () => get().slots[0]!.copies.map(({ id }) => id);
    const kept = copies();
    for (const act of everything) act();
    expect(get().business).toBe(business);
    expect(get().designs).toBe(designs);
    expect(get().diary).toBe(diary);
    expect(copies()).toEqual(kept);

    expect(copyForTests(useGame)).toBe(2);
    for (const act of everything) {
      const before = get().business;
      act();
      expect(get().business).not.toBe(before);
      expect(isTest(get())).toBe(true);
    }
    expect(get().saveOf(1)!.business).toEqual(business);

    // The letter about the lie wants an answer before anything else may happen.
    const doubted = get().business;
    travel('a week', (from) => skip(from, 7));
    expect(get().business).toBe(doubted);
  });
});
