/**
 * The app's one audio context. Made on first use, asleep whenever nothing is
 * playing or the page is out of sight, so it never drains a battery for nothing.
 */
import { Desk } from './desk';

export interface Rig {
  ctx: AudioContext;
  desk: Desk;
}

let rig: Rig | null = null;
let failed = false;
/** Music keeps the context awake; a single sound only borrows it. */
let held = false;
let sleep: ReturnType<typeof setTimeout> | undefined;

const hidden = () => typeof document !== 'undefined' && document.hidden;

function create(): Rig | null {
  if (rig || failed) return rig;
  try {
    const ctx = new AudioContext({ latencyHint: 'balanced' });
    rig = { ctx, desk: new Desk(ctx) };
    document.addEventListener('visibilitychange', () => (document.hidden ? doze(180) : reopen()));
    // Browsers only allow sound after a touch, and phones take it away after a call.
    for (const touch of ['pointerup', 'touchend', 'click', 'keydown'])
      document.addEventListener(touch, () => held && resume(), { capture: true, passive: true });
  } catch {
    failed = true;
  }
  return rig;
}

function resume() {
  if (rig && rig.ctx.state !== 'running' && !hidden()) void rig.ctx.resume().catch(() => undefined);
}

/** Fades the music and lets the context sleep after a moment. */
function doze(after: number) {
  if (!rig) return;
  const { ctx, desk } = rig;
  if (hidden()) desk.music.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  clearTimeout(sleep);
  sleep = setTimeout(() => {
    if (!held || hidden()) void ctx.suspend().catch(() => undefined);
  }, after);
}

function reopen() {
  if (!rig || !held) return;
  clearTimeout(sleep);
  resume();
  rig.desk.music.gain.setTargetAtTime(1, rig.ctx.currentTime, 0.25);
}

/** Wakes the context and gives it back, or null where there is no sound at all. */
export function wake(): Rig | null {
  const r = create();
  resume();
  if (!held) doze(4000);
  return r;
}

/** Keep the context awake while music plays; let it sleep `after` milliseconds otherwise. */
export function hold(on: boolean, after = 1500) {
  held = on;
  if (on) {
    clearTimeout(sleep);
    if (rig) rig.desk.music.gain.setTargetAtTime(1, rig.ctx.currentTime, 0.05);
  } else doze(after);
}
