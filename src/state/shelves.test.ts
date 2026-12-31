import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newPhone } from '../design/defaults';
import { isOut } from '../design/days';
import { template } from '../design/templates';
import type { PhoneDesign } from '../design/types';
import { partsIn } from '../design/worked';
import { FakeDrawer } from './fakes';
import { parseSave } from './save';
import { openGame } from './store';
import { COMPANY, openCompany } from './testing';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-05-03T14:05:00'));
});
afterEach(() => void vi.useRealTimers());

/** Everything in it was out on 1 January, and nobody wrote down a day. */
const draft = (id: string, year: number): PhoneDesign => ({
  ...template(year, 'middle', '01-01'),
  day: undefined,
  id,
});

describe('drafts from before the calendar', () => {
  /** A company of step 1 with drafts of three years, which opens in 2013. */
  const opening = () => {
    const { useGame } = openGame(new FakeDrawer());
    const get = useGame.getState;
    get().found(COMPANY);
    for (const year of [2009, 2013, 2024]) get().start(draft(`d${year}`, year));
    vi.setSystemTime(Date.now() + 60_000);
    return get;
  };
  const byId = (designs: readonly PhoneDesign[], id: string) => designs.find((d) => d.id === id)!;

  it('go on from the shelves of the day on which the company opens, and later ones stay concepts', () => {
    const get = opening();
    get().openBusiness(2013);
    for (const id of ['d2009', 'd2013']) {
      const now = byId(get().designs, id);
      expect(now).toMatchObject({ year: 2013, day: '01-01', stage: 'draft' });
      for (const { part } of partsIn(now)) expect(isOut(part, now)).toBe(true);
    }
    expect(byId(get().designs, 'd2024')).toMatchObject({ year: 2024 });
    expect(byId(get().designs, 'd2024').day).toBeUndefined();
  });

  it('do so in a save as well whose company has been open for a while', () => {
    const get = opening();
    const before = get().designs;
    get().openBusiness(2013);
    // What a save of the version before this one holds.
    const old = { ...get().saveOf()!, designs: before };
    // Drawn on purpose for a year gone by, after the opening.
    const retro = { ...draft('retro', 2008), createdAt: Date.now() + 1000 };
    const read = parseSave(JSON.stringify({ ...old, designs: [retro, ...before] }))!;
    expect(byId(read.designs, 'd2013').day).toBe('01-01');
    expect(byId(read.designs, 'd2009')).toMatchObject({ year: 2013, day: '01-01' });
    expect(byId(read.designs, 'd2024').day).toBeUndefined();
    expect(byId(read.designs, 'retro')).toMatchObject({ year: 2008 });
    expect(byId(read.designs, 'retro').day).toBeUndefined();
  });

  it('and so does a signed one that is opened again', () => {
    const { get } = openCompany(1);
    const phone = newPhone({ ...template(2007, 'middle', '01-01'), day: undefined, id: 'old' });
    get().restore({ ...phone, stage: 'locked' });
    get().unlock('old');
    expect(byId(get().designs, 'old')).toMatchObject({ stage: 'draft', day: '01-01' });
  });
});

describe('a line on the box about a part that goes away', () => {
  it('goes with it, and undo brings both back', () => {
    const { get } = openCompany(3, {}, 2020);
    const plain = template(2020, 'middle', '01-01');
    const claims = [
      { kind: 'plugs' as const, value: 20 },
      { kind: 'fall' as const, value: 1 },
    ];
    const id = get().start({ ...plain, id: 'plug', box: { ...plain.box, claims } });
    const now = () => get().designs.find((d) => d.id === id)!;
    get().edit(id, (d) => ({ ...d, details: { ...d.details, port: 'none' } }));
    expect(now().box.claims).toEqual([claims[1]]);
    get().undo();
    expect(now().box.claims).toEqual(claims);
    expect(now().details.port).not.toBe('none');
  });

  it('is left out of a save that still holds one', () => {
    const plain = template(2020, 'middle', '01-01');
    const design = {
      ...plain,
      details: { ...plain.details, port: 'none' as const },
      box: { ...plain.box, claims: [{ kind: 'plugs' as const, value: 20 }] },
    };
    const { get } = openCompany(3, {}, 2020);
    const save = parseSave(JSON.stringify({ ...get().saveOf()!, designs: [design] }))!;
    expect(save.designs[0]!.box.claims).toBeUndefined();
  });
});
