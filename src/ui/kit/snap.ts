/** The movement of the bottom sheet, as plain sums so it can be tested. */
export type SheetStop = 'peek' | 'half' | 'full';
/** Visible height of the sheet at each stop, in pixels. */
export type Stops = Record<SheetStop, number>;

const ORDER: SheetStop[] = ['peek', 'half', 'full'];
/** Pixels per second that count as a flick. */
const FLICK = 450;
/** Seconds of travel a release carries on for. */
const CARRY = 0.16;
/** How quickly the sheet settles. */
const STIFFNESS = 17;

export function sheetStops(room: number, peek: number, half: number, gap: number): Stops {
  const full = Math.max(peek, room - gap);
  return { peek, half: Math.min(full, Math.max(peek, Math.round(room * half))), full };
}

/** Where a released sheet comes to rest. Velocity is upwards, in pixels per second. */
export function landing(height: number, velocity: number, stops: Stops): SheetStop {
  const near = (h: number, from: SheetStop[]) =>
    from.reduce((a, b) => (Math.abs(stops[b] - h) < Math.abs(stops[a] - h) ? b : a));
  const aim = height + velocity * CARRY;
  if (Math.abs(velocity) < FLICK) return near(aim, ORDER);
  // A flick always gets somewhere, even if it was short.
  const ahead = ORDER.filter((s) => (velocity > 0 ? stops[s] > height + 1 : stops[s] < height - 1));
  return near(aim, ahead.length ? ahead : ORDER);
}

/** The next stop up or down, skipping stops at the same height. */
export function nextStop(from: SheetStop, direction: 1 | -1, stops: Stops): SheetStop {
  const list = direction === 1 ? ORDER : [...ORDER].reverse();
  return list.slice(list.indexOf(from) + 1).find((s) => stops[s] !== stops[from]) ?? from;
}

/** Past either end the sheet follows the finger less and less. */
export function resist(height: number, min: number, max: number): number {
  const give = (over: number) => (over * 40) / (over + 80);
  if (height > max) return max + give(height - max);
  if (height < min) return min - give(min - height);
  return height;
}

/** Limits a throw to what the spring can catch without running past the stop. */
export function tame(velocity: number, distance: number): number {
  const most = STIFFNESS * Math.abs(distance) + 200;
  return Math.min(most, Math.max(-most, velocity));
}

export interface Motion {
  at: number;
  velocity: number;
}

/** One frame of a critically damped spring. Exact, so slow frames stay stable. */
export function spring({ at, velocity }: Motion, target: number, dt: number): Motion {
  const away = at - target;
  const push = (velocity + STIFFNESS * away) * dt;
  const fade = Math.exp(-STIFFNESS * dt);
  return { at: target + (away + push) * fade, velocity: (velocity - STIFFNESS * push) * fade };
}

export interface Sample {
  y: number;
  /** Milliseconds. */
  t: number;
}

/** Milliseconds of movement that count, and how long a pause cancels a throw. */
const RECENT = 100;

/** Upward speed of a finger as it lets go, in pixels per second. */
export function speedOf(samples: Sample[], now: number): number {
  const last = samples.at(-1);
  if (!last || now - last.t > RECENT) return 0;
  const first = samples.find((s) => last.t - s.t <= RECENT)!;
  return first === last ? 0 : ((first.y - last.y) / (last.t - first.t)) * 1000;
}
