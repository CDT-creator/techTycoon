import { describe, expect, it } from 'vitest';
import { daysText, dollars } from '../costs';
import { bugsLeft, hiddenLine, namedTitle, span } from './labWords';
import { counted } from './MeasureSheet';
import { scaleFor, scoreText } from './ScoreBand';
import { kept } from './prototypeWords';
import { without } from './sampleWords';

const range = (low: number, high: number) => ({ low, middle: (low + high) / 2, high });
const sheet = (low: number, high: number, round = 1, mended = 0) =>
  ({ hidden: range(low, high), round, mended }) as Parameters<typeof hiddenLine>[0];

describe('words of the first three stops', () => {
  it('write days and money', () => {
    expect([0, 1, 6, -10].map(daysText)).toEqual(['No delay', '+1 day', '+6 days', '−10 days']);
    expect([4_000_000, -4_000_000, 0, -20].map(dollars)).toEqual([
      '$40,000',
      '−$40,000',
      '$0',
      '$0',
    ]);
  });

  it('count bugs without a "0 to"', () => {
    expect([range(2, 6), range(0, 3), range(4, 4)].map(span)).toEqual(['2 to 6', 'up to 3', '4']);
    expect(bugsLeft(range(0, 1))).toBe('up to 1 bug left');
    expect(bugsLeft(range(0, 0))).toBe('No bug that anybody knows of');
    expect(namedTitle([])).toBe('Nothing left with a name');
    expect(hiddenLine(sheet(2, 6))).toBe('Another 2 to 6 are hiding.');
    expect(hiddenLine(sheet(0, 6))).toBe('Up to 6 more may be hiding.');
    expect(hiddenLine(sheet(0, 1, 2, 4))).toBe(
      'Four mended since last time. One more may be hiding.',
    );
    expect(hiddenLine(sheet(0, 0))).toBe('Nobody thinks that there are more.');
  });

  it('count a figure up without changing how it is written', () => {
    expect(counted('39.2\u00a0°C', 0.5)).toBe('19.6\u00a0°C');
    expect(counted('112\u00a0g', 0.5)).toBe('56\u00a0g');
    expect(counted('4.4 h', 1)).toBe('4.4 h');
  });

  it('put forecasts on one scale that holds them all', () => {
    const scores = [range(6.2, 7.2), range(7.1, 7.9)];
    const { low, high } = scaleFor(scores);
    expect([low, high]).toEqual([5, 9]);
    expect(scaleFor([range(9.4, 10)]).high).toBe(10);
    expect(scoreText(range(6.6, 7.6))).toBe('6.6 to 7.6');
    expect(scoreText(range(7, 7))).toBe('7.0');
  });

  it('turn names into parts of a sentence', () => {
    expect(kept('The body of 12.9 mm')).toBe('Keeps the body of 12.9 mm');
    expect(without('seam', 'a gap between glass and frame')).toBe('No gap between glass and frame');
    expect(without('shades', 'two shades of the same colour')).toBe('One shade of one colour');
  });
});
