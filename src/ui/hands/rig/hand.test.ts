import { describe, expect, it } from 'vitest';
import { onTheRig, type RigSetting, type RigTrial } from '../../../business';
import { klasses, template } from '../../../design/templates';
import { type Hand, handFor, partOf, roundedUp } from './hand';

/** Holds on for some seconds, and says what the phone goes through by then. */
const after = (hand: Hand, seconds: number) => {
  let now = hand.step(0);
  for (let t = 0; t < seconds; t += 1 / 60) now = hand.step(1 / 60);
  return now;
};
const TESTS: RigTrial[] = ['drop', 'water', 'bend', 'climate', 'wear'];

describe('a hand on the rig', () => {
  it('has done nothing when it only touches a phone', () => {
    for (const test of TESTS) {
      const hand = handFor(test, 'corner');
      after(hand, 0.2);
      expect(hand.let(), test).toBeNull();
    }
  });

  it('lifts a phone as far as the finger goes, and higher in a throw', () => {
    const calm = handFor('drop', 'edge');
    calm.pull(0, -0.4);
    after(calm, 1);
    expect(calm.let()).toEqual({ test: 'drop', metres: 1.4, side: 'edge' });
    const thrown = handFor('drop', 'edge');
    for (let i = 1; i <= 6; i++) {
      thrown.pull(0, (-0.4 * i) / 6);
      thrown.step(1 / 60);
    }
    expect((thrown.let() as { metres: number }).metres).toBeGreaterThan(1.8);
    // Put back on the stone, it has not been dropped.
    calm.pull(0, -0.02);
    after(calm, 1);
    expect(calm.let()).toBeNull();
  });

  it('finds the metre that the box speaks of, and counts anew when it goes deeper', () => {
    const hand = handFor('water', 'corner');
    hand.pull(0, 0.13);
    after(hand, 5);
    const first = hand.let() as { metres: number; minutes: number };
    expect(first.metres).toBe(1);
    expect(first.minutes).toBeGreaterThan(25);
    hand.pull(0, 0.05);
    expect((hand.let() as { metres: number }).metres).toBe(1);
    hand.pull(0, 0.49);
    after(hand, 1.2);
    expect(hand.let()).toEqual({ test: 'water', metres: 4.4, minutes: 1 });
  });

  it('remembers the hardest press and the furthest degree, also when it eases off', () => {
    const press = handFor('bend', 'corner');
    press.pull(0, 0.3);
    press.pull(0, 0);
    expect(press.step(0.1)).toEqual({ test: 'bend', kilograms: 0 });
    expect(press.let()).toEqual({ test: 'bend', kilograms: 69 });
    const winter = handFor('climate', 'corner');
    winter.pull(-0.3, 0);
    after(winter, 2);
    winter.pull(0, 0);
    after(winter, 2);
    expect(winter.let()).toEqual({ test: 'climate', degrees: -13 });
  });

  it('breaks at an amount that the rules break it at as well', () => {
    const breaks = (test: RigTrial, across: number, down: number) => {
      for (const klass of klasses)
        for (const year of [2007, 2013, 2025]) {
          const phone = template(year, klass);
          const hand = handFor(test, 'corner');
          hand.pull(across, down);
          let now: RigSetting = hand.step(0);
          for (let i = 0; i < 1200 && onTheRig(phone, 3, now).held; i++) now = hand.step(1 / 60);
          if (onTheRig(phone, 3, now).held) continue;
          const written = roundedUp(now);
          expect(onTheRig(phone, 3, written).held, `${test} ${year} ${klass}`).toBe(false);
          for (const n of Object.values(written))
            if (typeof n === 'number') expect(n).toBeCloseTo(Number(n.toFixed(1)));
        }
    };
    breaks('water', 0, 0.13);
    breaks('bend', 0, 0.9);
    breaks('climate', 1, 0);
    breaks('climate', -1, 0);
    breaks('wear', 0, 0);
  });
});

it('leads the machine from nothing to exactly what was dialled', () => {
  const dialled: RigSetting[] = [
    { test: 'drop', metres: 1.2, side: 'face' },
    { test: 'water', metres: 2, minutes: 30 },
    { test: 'bend', kilograms: 40 },
    { test: 'climate', degrees: -15 },
    { test: 'wear', thousands: 5 },
  ];
  for (const setting of dialled) {
    expect(partOf(setting, 1)).toEqual(setting);
    expect(onTheRig(template(2012, 'middle'), 3, partOf(setting, 0)).strain).toBeLessThan(0.01);
  }
});
