import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import { lastModelOf } from './lastModel';
import { classesOf, heldTo, readNumber, standingOf, writtenLike } from './dialMaths';

describe('a number typed on a dial', () => {
  it('may have a decimal comma', () => {
    expect(readNumber('8,4')).toBe(8.4);
    expect(readNumber('8.4 mm')).toBe(8.4);
    expect(readNumber(' 12,25 ')).toBe(12.25);
  });
  it('may have a comma between thousands', () => {
    expect(readNumber('4,150')).toBe(4150);
    expect(readNumber('4,150.5')).toBe(4150.5);
    expect(readNumber('1,234,567')).toBe(1234567);
  });
  it('is nothing without a digit', () => {
    expect(readNumber('')).toBeNull();
    expect(readNumber('thin')).toBeNull();
  });
});

describe('the unit of a dial', () => {
  it('comes from the way the figure is written', () => {
    expect(writtenLike('4,150\u00a0mAh').unit).toBe('mAh');
    expect(writtenLike('72\u00a0mm').unit).toBe('mm');
    expect(writtenLike('810 nits').unit).toBe('nits');
  });
  it('goes from millimetres to inches and back to the same step', () => {
    const inches = writtenLike('0.35\u00a0in');
    const thickness = { min: 4.5, max: 20, step: 0.1 };
    expect(inches.shown(8.9)).toBe(0.35);
    for (const mm of [4.5, 6.2, 8.9, 12.5, 20])
      expect(Math.abs(heldTo(inches.meant(inches.shown(mm)), thickness) - mm)).toBeLessThan(0.16);
  });
});

describe('who leads', () => {
  it('is this phone once it is past every rival', () => {
    expect(standingOf(4800, 2900, 3100)).toEqual({ first: true, behind: true });
    expect(standingOf(2000, 4100, 3100)).toEqual({ first: false, behind: false });
  });
  it('is the smallest where less is better', () => {
    expect(standingOf(6.8, 7.1, 7.4, true).first).toBe(true);
    expect(standingOf(8.8, 7.1, 7.4, true)).toEqual({ first: false, behind: false });
  });
});

describe('our last model', () => {
  const phone = (name: string, year: number, stage: 'locked' | 'draft', createdAt: number) => ({
    ...newPhone({ name, year }),
    id: name,
    stage,
    createdAt,
  });
  const now = phone('Model Three', 2010, 'draft', 5);
  it('is the latest one that was signed', () => {
    const shelf = [phone('One', 2007, 'locked', 1), phone('Two', 2009, 'locked', 2), now];
    expect(lastModelOf(now, shelf)?.name).toBe('Two');
  });
  it('is never a draft, itself or a phone from the future', () => {
    const shelf = [phone('Sketch', 2009, 'draft', 3), phone('Later', 2014, 'locked', 4), now];
    expect(lastModelOf(now, shelf)).toBeNull();
  });
});

describe('the classes on the card of a dial', () => {
  it('share a line when they stand together', () => {
    const called = (entry: number, middle: number, top: number) =>
      classesOf({ entry, middle, top }).map((c) => `${c.called} ${c.value}`);
    expect(called(1, 2, 3)).toEqual(['Entry 1', 'Middle 2', 'Top 3']);
    expect(called(0, 0, 15)).toEqual(['Entry and middle 0', 'Top 15']);
    expect(called(0, 0, 0)).toEqual(['Every 0']);
  });
});
