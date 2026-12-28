import { useEffect, useSyncExternalStore } from 'react';
import { type Happening, waitingFor } from '../business';
import type { Speed } from '../business';
import { type Screen, useGame } from '../state/store';
import { useCovered } from './overlay';

/** A day at normal speed, in milliseconds. */
export const DAY = 2000;

/** What the clock needs of the world, so that a test can turn the hands. */
export interface Hands {
  set(run: () => void, after: number): number;
  clear(id: number): void;
}
const inPage: Hands = {
  set: (run, after) => window.setTimeout(run, after),
  clear: (id) => clearTimeout(id),
};

/**
 * Lets days pass, one after another. A day begins anew whenever the clock is wound, and time that
 * went by while it stood still, or while a slow device was busy, is never made up for.
 */
export function openClock(pass: () => void, hands: Hands = inPage) {
  let next = 0;
  const stop = () => {
    hands.clear(next);
    next = 0;
  };
  return {
    stop,
    run(speed: Speed) {
      stop();
      const day = () => {
        next = hands.set(day, DAY / speed);
        // Last, because what the day brings may stop the clock.
        pass();
      };
      next = hands.set(day, DAY / speed);
    },
  };
}

/**
 * One day of the company. What asks a question holds the clock by itself until it is answered. Phones that
 * are sold out and a bank that steps in ask nothing, so there the clock is stopped for the player to look.
 */
export function passDay(): Happening[] {
  const { tick, setRunning } = useGame.getState();
  const happenings = tick();
  const { business } = useGame.getState();
  if (happenings.some((h) => h.stops) && business && !waitingFor(business)) setRunning(false);
  return happenings;
}

const usePageInSight = () =>
  useSyncExternalStore(
    (fn) => {
      document.addEventListener('visibilitychange', fn);
      return () => document.removeEventListener('visibilitychange', fn);
    },
    () => !document.hidden,
  );

/**
 * Winds the clock of the company for as long as the garage is on the screen: it goes while the player wants
 * it to, nothing waits, nothing lies over the garage and the page is in sight. True while it goes.
 */
export function useClock(onDay: (happenings: Happening[]) => void): boolean {
  const wanted = useGame((s) => s.running);
  const speed = useGame((s) => s.business?.speed ?? 1);
  const held = useGame((s) => !s.business || waitingFor(s.business) !== null);
  const covered = useCovered();
  const inSight = usePageInSight();
  const going = wanted && !held && !covered && inSight;
  useEffect(() => {
    if (!going) return undefined;
    const clock = openClock(() => onDay(passDay()));
    clock.run(speed);
    return clock.stop;
  }, [going, speed, onDay]);
  return going;
}

const isHome = (screen: Screen | undefined) => screen?.name === 'home';
/**
 * Whoever leaves the garage by their own choice finds the clock standing when they come back. Whoever goes to
 * answer what it stopped for finds it going on as before.
 */
export function stopWhenLeaving() {
  return useGame.subscribe((now, was) => {
    if (!now.running || !isHome(was.stack.at(-1)) || isHome(now.stack.at(-1))) return;
    if (now.business && !waitingFor(now.business)) now.setRunning(false);
  });
}
