import { describe, expect, it } from 'vitest';
import { openBack } from './back';

/** A browser with a history that only counts its steps. */
function browser() {
  const log: string[] = [];
  let steps = 0;
  const back = openBack({
    add: () => {
      steps += 1;
      return true;
    },
    take: () => {
      steps -= 1;
      back.went();
    },
  });
  /** What a player does, and what the page does after it. */
  const press = () => {
    if (!steps) return log.push('left the game');
    steps -= 1;
    back.went();
    back.settle();
    return undefined;
  };
  return { back, log, press, steps: () => steps };
}

describe('the Back button', () => {
  it('closes what is open, then the screen, then leaves', () => {
    const { back, log, press } = browser();
    back.screen(() => {
      log.push('garage');
      back.screen(null);
    });
    const closed = back.opened(() => {
      log.push('dialog closed');
      closed();
    });
    back.settle();
    press();
    press();
    press();
    expect(log).toEqual(['dialog closed', 'garage', 'left the game']);
  });

  it('works by itself where the button can be heard, and says when there is nothing to do', () => {
    const log: string[] = [];
    const back = openBack({ add: () => false, take: () => log.push('a step') });
    back.screen(() => {
      log.push('garage');
      back.screen(null);
    });
    const closed = back.opened(() => {
      log.push('dialog closed');
      closed();
    });
    back.settle();
    expect([back.press(), back.press(), back.press()]).toEqual([true, true, false]);
    expect(log).toEqual(['dialog closed', 'garage']);
  });

  it('keeps no step behind for something that was closed by its own button', () => {
    const { back, log, press, steps } = browser();
    const closed = back.opened(() => log.push('closed twice'));
    back.settle();
    expect(steps()).toBe(1);
    closed();
    back.settle();
    expect(steps()).toBe(0);
    press();
    expect(log).toEqual(['left the game']);
  });

  it('asks again when something will not close', () => {
    const { back, log, press } = browser();
    back.opened(() => log.push('asked'));
    back.settle();
    press();
    press();
    expect(log).toEqual(['asked', 'asked']);
  });

  it('gives up quietly where the history may not be touched', () => {
    let tries = 0;
    const back = openBack({ add: () => ((tries += 1), false), take: () => {} });
    back.opened(() => {});
    back.settle();
    back.settle();
    expect(tries).toBe(1);
  });
});
