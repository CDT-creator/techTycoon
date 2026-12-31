import { describe, expect, it } from 'vitest';
import { changeTest, copyForTests, hasEveryPart, isTest, keepMark, withEveryPart } from './dev';
import { parseSave } from './save';
import { openGame } from './store';
import { openCompany } from './testing';

/** A real company in place 1, and its copy for dev mode open in place 2. */
function withCopy() {
  const tab = openCompany(7);
  tab.until('lab');
  const real = tab.get().saveOf(1)!;
  const stop = keepMark(tab.useGame);
  const slot = copyForTests(tab.useGame);
  return { ...tab, real, slot, stop };
}
const strip = ({ lastSeen: _when, ...save }: object & { lastSeen: number }) => save;

describe('a test company', () => {
  it('is a copy of its own, marked and named', () => {
    const { get, real, slot } = withCopy();
    expect(slot).toBe(2);
    expect(get().slot).toBe(2);
    expect(get().company!.name).toBe('Moth & Lamp (Dev)');
    expect(isTest(get())).toBe(true);
    expect(get().business).toEqual(real.business);
    expect(get().designs).toEqual(real.designs);
  });

  it('leaves the real one alone, whatever is done to it', () => {
    const { get, useGame, real, until, id } = withCopy();
    changeTest(useGame, { business: { ...get().business!, fans: 1234 } });
    until('price');
    get().edit(id, (d) => ({ ...d, box: { ...d.box, ribbon: !d.box.ribbon } }));
    get().saveNow();
    expect(strip(get().saveOf(1)!)).toEqual(strip(real));
    get().removeSlot(2);
    expect(get().slot).toBe(1);
    expect(isTest(get())).toBe(false);
    expect(strip(get().saveOf()!)).toEqual(strip(real));
  });

  it('is the only kind that dev mode changes', () => {
    const { get, useGame } = openCompany(7);
    const { business, designs, diary, company, stack } = get();
    expect(changeTest(useGame, { business: { ...business!, fans: 9 }, designs: [] })).toBe(false);
    expect(changeTest(useGame, { diary: withEveryPart(diary, true) })).toBe(false);
    expect(get()).toMatchObject({ business, designs, diary, company, stack });
    expect(get().business).toBe(business);
    expect(get().designs).toBe(designs);
    expect(get().diary).toBe(diary);
  });

  it('is not made where there is no room for it', () => {
    const { get, useGame } = openCompany(7);
    while (get().copySlot(1));
    const before = get().business;
    expect(copyForTests(useGame)).toBeNull();
    expect(get().business).toBe(before);
    expect(isTest(get())).toBe(false);
  });
});

describe('the mark', () => {
  it('outlasts any number of newer lines, also where only the shops’ part of dev mode runs', () => {
    const { get } = withCopy();
    for (let i = 0; i < 300; i++) get().note(`line:${i}`, `Did ${i}`);
    expect(isTest(get())).toBe(true);
    expect(get().diary.filter((line) => line.key === 'dev')).toHaveLength(1);
  });

  it('comes along with a save, a save code and a copy', () => {
    const { get, drawer } = withCopy();
    get().keepCopy('Mine');
    get().saveNow();
    expect(isTest(openGame(drawer).useGame.getState())).toBe(true);
    expect(isTest(parseSave(JSON.stringify(get().saveOf()))!)).toBe(true);
    const copy = get().slots[1]!.copies.find((c) => c.name === 'Mine')!;
    expect(get().restoreCopy(2, copy.id)).toBe(true);
    expect(isTest(get())).toBe(true);
  });

  it('does not rub off on another company', () => {
    const { get } = withCopy();
    get().openSlot(1);
    expect(isTest(get())).toBe(false);
    get().note('more', 'Did more');
    expect(isTest(get())).toBe(false);
    get().newSlot();
    get().found({ founder: 'Ada', name: 'Northwind', logo: 'orbit', colour: '#f2663c' });
    expect(isTest(get())).toBe(false);
  });

  it('remembers whether every part is there', () => {
    const { get, useGame } = withCopy();
    expect(hasEveryPart(get())).toBe(false);
    changeTest(useGame, { diary: withEveryPart(get().diary, true) });
    expect(hasEveryPart(get()) && isTest(get())).toBe(true);
    changeTest(useGame, { diary: withEveryPart(get().diary, false) });
    expect(hasEveryPart(get())).toBe(false);
    expect(isTest(get())).toBe(true);
  });
});
