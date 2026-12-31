import type { RigSetting, RigTrial, Side } from '../../../business';

/**
 * The tests of the rig as a hand does them. A finger lies anywhere on the picture, and what counts is how far it has
 * gone since it came down, so one slow finger is always enough. Lengths are shares of the height of the picture.
 */
export interface Hand {
  /** How far all fingers have gone, each counted from where it came down. */
  pull(across: number, down: number): void;
  /** What the phone goes through just now, after some more time. */
  step(dt: number): RigSetting;
  /** What it has gone through once it is let go, or null when that was nothing worth a prototype. */
  let(): RigSetting | null;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const tenth = (n: number) => Number(n.toFixed(1));

/** The highest it can be lifted, and the lowest from which a fall is one. */
const [HIGHEST, LOWEST] = [3, 0.3];
/** Metres that a finger lifts it on its way over the whole picture. */
const LIFTS = 3.4;
/** Seconds that a phone flies on that is let go in the middle of a throw. */
const FLIES = 0.14;

function lift(side: Side): Hand {
  let [metres, speed, before] = [0, 0, 0];
  return {
    pull(_across, down) {
      metres = clamp(-down * LIFTS, 0, HIGHEST);
    },
    step(dt) {
      if (dt > 0) speed += ((metres - before) / dt - speed) * Math.min(1, dt * 14);
      before = metres;
      return { test: 'drop', metres, side };
    },
    let() {
      const high = tenth(Math.min(HIGHEST, metres + Math.max(0, speed) * FLIES));
      return high < LOWEST ? null : { test: 'drop', metres: high, side };
    },
  };
}

/** Metres down over the whole picture, and how near to one metre a finger has to be to mean it. */
const [SINKS, DEEPEST, NEAR] = [9, 8, 0.45];
/** Minutes that have gone by after some seconds: slowly at first, so that a short dip can be a short one. */
const minutesAfter = (seconds: number) => Math.min(120, 1.2 * seconds ** 2);

function dunk(): Hand {
  let [metres, seconds] = [0, 0];
  const now = (minutes: number): RigSetting => ({ test: 'water', metres, minutes });
  return {
    pull(_across, down) {
      const to = clamp(down * SINKS, 0, DEEPEST);
      const depth = Math.abs(to - 1) < NEAR ? 1 : tenth(Math.round(to * 5) / 5);
      if (depth <= metres) return;
      // Deeper is another test, and its clock begins anew.
      metres = depth;
      seconds = 0;
    },
    step(dt) {
      if (metres) seconds += dt;
      return now(minutesAfter(seconds));
    },
    let() {
      const minutes = Math.floor(minutesAfter(seconds));
      return minutes < 1 ? null : now(minutes);
    },
  };
}

/** Kilograms for the way over the whole picture. Two thumbs press together. */
const PRESSES = 230;
function press(): Hand {
  let [now, most] = [0, 0];
  const at = (kilograms: number): RigSetting => ({ test: 'bend', kilograms });
  return {
    pull(_across, down) {
      now = clamp(down * PRESSES, 0, 200);
      most = Math.max(most, now);
    },
    step: () => at(now),
    let: () => (most < 5 ? null : at(Math.floor(most))),
  };
}

/** Degrees for the way over as much as the picture is high, and how many of them come in a second. */
const [WARMS, COMES, ROOM] = [110, 42, 20];
function weather(): Hand {
  let [goal, now, furthest] = [ROOM, ROOM, ROOM];
  const at = (degrees: number): RigSetting => ({ test: 'climate', degrees });
  return {
    pull(across) {
      goal = clamp(ROOM + across * WARMS, -40, 90);
    },
    step(dt) {
      now += clamp(goal - now, -COMES * dt, COMES * dt);
      if (Math.abs(now - ROOM) > Math.abs(furthest - ROOM)) furthest = now;
      return at(now);
    },
    let: () => (Math.abs(furthest - ROOM) < 5 ? null : at(ROOM + Math.trunc(furthest - ROOM))),
  };
}

/** Thousands of times after some seconds: a rubber finger that finds its rhythm. */
const timesAfter = (seconds: number) => Math.min(40, 1.1 * seconds ** 1.5);
function tire(): Hand {
  let seconds = 0;
  const at = (thousands: number): RigSetting => ({ test: 'wear', thousands });
  return {
    pull: () => undefined,
    step(dt) {
      seconds += dt;
      return at(timesAfter(seconds));
    },
    let() {
      const thousands = Math.floor(timesAfter(seconds));
      return thousands < 1 ? null : at(thousands);
    },
  };
}

export function handFor(test: RigTrial, side: Side): Hand {
  switch (test) {
    case 'drop':
      return lift(side);
    case 'water':
      return dunk();
    case 'bend':
      return press();
    case 'climate':
      return weather();
    case 'wear':
      return tire();
  }
}

/** The whole amount at which it has given way: the next one up. */
export function roundedUp(setting: RigSetting): RigSetting {
  switch (setting.test) {
    case 'drop':
      return setting;
    case 'water':
      return { ...setting, minutes: Math.max(1, Math.ceil(setting.minutes)) };
    case 'bend':
      return { ...setting, kilograms: Math.ceil(setting.kilograms) };
    case 'climate': {
      const away = setting.degrees - ROOM;
      return { ...setting, degrees: ROOM + Math.sign(away) * Math.ceil(Math.abs(away)) };
    }
    case 'wear':
      return { ...setting, thousands: Math.ceil(setting.thousands) };
  }
}

/** What the machine has done of a setting at a share of its way, when nobody lends it a hand. */
export function partOf(setting: RigSetting, share: number): RigSetting {
  switch (setting.test) {
    case 'drop':
      return { ...setting, metres: setting.metres * share };
    case 'water':
      // It sinks first, and then the clock runs.
      return { ...setting, minutes: setting.minutes * Math.max(0, (share - 0.3) / 0.7) };
    case 'bend':
      return { ...setting, kilograms: setting.kilograms * share };
    case 'climate':
      return { ...setting, degrees: ROOM + (setting.degrees - ROOM) * share };
    case 'wear':
      return { ...setting, thousands: setting.thousands * share };
  }
}
/** Seconds that it takes for all of it. */
export const TAKES: Record<RigTrial, number> = {
  drop: 1,
  water: 4.6,
  bend: 1.6,
  climate: 2.6,
  wear: 4,
};
