import { describe, expect, it } from 'vitest';
import { Pace } from './pace';

/** Runs for some seconds on a screen of that speed. Says how much time the phone saw, and how many pictures. */
function run(hertz: number, pictures: number, seconds = 6) {
  const pace = new Pace();
  pace.begin(1000);
  let [passed, drawn] = [0, 0];
  for (let i = 1; i <= hertz * seconds; i++) {
    const gone = pace.next(1000 + (i * 1000) / hertz, 1000 / pictures);
    if (gone === null) continue;
    passed += gone;
    drawn++;
  }
  return { passed, drawn };
}

describe('the pace of the held phone', () => {
  it('lets the same time pass on every screen', () => {
    for (const hertz of [60, 90, 120, 144])
      for (const pictures of [22, 30, 60, 90, 120]) {
        const { passed } = run(hertz, pictures);
        expect(Math.abs(passed - 6), `${pictures} a second on ${hertz} Hz`).toBeLessThan(0.06);
      }
  });

  it('draws as many pictures as the phone manages, if the screen shows as many', () => {
    expect(run(60, 22).drawn / 6).toBeCloseTo(22, 0);
    expect(run(120, 60).drawn / 6).toBeCloseTo(60, 0);
    expect(run(60, 120).drawn / 6).toBeCloseTo(60, 0);
  });

  it('does not make up for a time in which nothing was drawn', () => {
    const pace = new Pace();
    pace.begin(0);
    expect(pace.next(5000, 20)).toBe(0.12);
    expect(pace.next(5010, 20)).toBeNull();
    expect(pace.next(5020, 20)).toBeCloseTo(0.02);
  });
});
