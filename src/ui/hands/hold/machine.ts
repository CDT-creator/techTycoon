import type { PhoneDesign } from '../../../design/types';
import { lookIn } from '../../../design/selwick';
import type { AppId } from './apps';
import { type App, apps, type Report } from './apps';
import { dressOf } from './dress';
import { type Feel, paceAt, warmthAfter } from './feel';
import { fewColours } from './few';
import { openHome } from './home';
import { openLock } from './lock';
import type { Sheet } from './page';
import { stitches, write } from './dress';

/** What an app gets from the phone it runs on. */
export interface Phone extends Sheet {
  design: PhoneDesign;
  feel: Feel;
  /** How warm it is, 0 to 1, and what is left of its pace. */
  warmth(): number;
  pace(): number;
  open(app: AppId): void;
  home(): void;
  /** Something has been done to its end: a game, a day, a song. */
  done(report: Report): void;
  /** Something moves again that had been still. */
  wake(): void;
}

type Touch = { kind: 'down' | 'move' | 'up'; x: number; y: number; at: number };
type Place = 'off' | 'lock' | 'home' | AppId;

/** What the glass and the chip of the player's own phone take already, in milliseconds. */
const OWN_DELAY = 25;
/** While a game runs, a second is as long as so many minutes. Nobody wants to wait for the heat. */
export const MINUTES = 0.4;
/** It cools down this much faster than it warmed up. */
const COOLS = 2;
/** What opening takes when a thing is still in the memory. */
const KEPT = 0.12;

/**
 * The held phone at work. It draws on a canvas that has as many pixels as the phone, as many pictures a
 * second as the phone manages, and hands over a touch only once the phone would have felt it. Between two
 * of its pictures nothing is drawn, so the phone that shows all this rests.
 */
export class Machine {
  private phone: Phone;
  private place: Place = 'lock';
  private app: App;
  private kept: { id: AppId; app: App }[] = [];
  private opening: { id: AppId; since: number; takes: number } | null = null;
  private queue: Touch[] = [];
  private raf = 0;
  private last = 0;
  private due = true;
  private moving = true;
  private minutes = 0;
  private paused = false;
  private frozen = 0;
  /** Told whenever the frame has something new to write. */
  onChange: (() => void) | null = null;
  onDone: ((report: Report) => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    design: PhoneDesign,
    readonly feel: Feel,
    hole: number,
  ) {
    const few = feel.colours.few;
    const c = canvas.getContext('2d', { alpha: false, willReadFrequently: few })!;
    this.phone = {
      c,
      w: canvas.width,
      h: canvas.height,
      u: canvas.height / 100,
      hole: hole * canvas.width,
      dress: dressOf(lookIn(design).id, design),
      design,
      feel,
      warmth: () => warmthAfter(this.minutes, feel.heat),
      pace: () => paceAt(this.phone.warmth(), feel.heat),
      open: (id) => this.open(id),
      home: () => this.home(),
      done: (report) => this.onDone?.(report),
      wake: () => {
        this.due = true;
        this.wake();
      },
    };
    this.app = this.lock();
  }
  private lock = () => openLock(this.phone, () => this.show('home', openHome(this.phone)));

  /** Where the player is, and how long the phone has worked hard, in its own minutes. */
  get at(): Place {
    return this.opening?.id ?? this.place;
  }
  get warmth() {
    return this.phone.warmth();
  }
  get worked() {
    return this.minutes;
  }
  /** Pictures a second just now. */
  get frames() {
    const { frames, gameFrames } = this.feel;
    return Math.max(8, Math.round((this.app.load ? gameFrames : frames) * this.phone.pace()));
  }

  start() {
    this.paused = false;
    this.last = performance.now();
    this.wake();
  }
  stop() {
    this.paused = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  dispose() {
    this.stop();
    for (const { app } of this.kept) app.close?.();
    this.app.close?.();
  }

  touch(kind: Touch['kind'], x: number, y: number) {
    const { w, h } = this.phone;
    this.queue.push({ kind, x: x * w, y: y * h, at: performance.now() });
    this.wake();
  }

  /** Opens an app. The first time it has to be read, later it may still be there. */
  open(id: AppId) {
    if (this.at === id) return;
    this.leave();
    const kept = this.kept.some((k) => k.id === id);
    const takes = this.feel.opens * apps[id].size * (kept ? KEPT : 1);
    this.opening = { id, since: performance.now(), takes: Math.max(90, takes) };
    this.due = true;
    this.onChange?.();
    this.wake();
  }
  home() {
    if (this.app.key?.('home')) return this.wake();
    if (this.at === 'home' || this.at === 'lock' || this.at === 'off') return;
    this.leave();
    this.opening = null;
    this.show('home', openHome(this.phone));
  }
  /** Something has gone wrong in it: for so long it neither moves nor answers. */
  freeze(milliseconds: number) {
    this.frozen = performance.now() + milliseconds;
    this.wake();
  }
  /** The key at its side: off, and with the next press on again, behind its ribbon. */
  power() {
    if (this.app.key?.('power')) return this.wake();
    const off = this.place === 'off';
    if (!off) this.leave();
    this.opening = null;
    const { c, w, h } = this.phone;
    const dark: App = {
      tick: () => false,
      touch: () => undefined,
      draw() {
        c.fillStyle = '#000';
        c.fillRect(0, 0, w, h);
      },
    };
    this.show(off ? 'lock' : 'off', off ? this.lock() : dark);
  }

  /** What was open stays in the memory, as far as there is room for it. */
  private leave() {
    const { place, app } = this;
    app.rest?.();
    if (place === 'lock' || place === 'home' || place === 'off') return app.close?.();
    this.kept = [{ id: place, app }, ...this.kept.filter((k) => k.id !== place)];
    for (const old of this.kept.slice(this.feel.keeps)) old.app.close?.();
    this.kept = this.kept.slice(0, this.feel.keeps);
  }

  private show(place: Place, app: App) {
    this.place = place;
    this.app = app;
    this.due = true;
    this.onChange?.();
    this.wake();
  }

  private wake() {
    if (!this.raf && !this.paused) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (now < this.frozen) return this.wake();
    const each = 1000 / this.frames;
    const gone = now - this.last;
    // A picture that is due within half a refresh of the real screen is due now.
    if (gone >= each - 4) {
      this.last = gone > 4 * each ? now : this.last + each;
      this.picture(now, Math.min(0.12, gone / 1000));
    }
    if (this.moving || this.due || this.queue.length || this.opening || this.warmth > 0.02)
      this.wake();
  };

  private picture(now: number, dt: number) {
    const late = Math.max(0, this.feel.delay - 2000 / this.feel.frames - OWN_DELAY);
    while (this.queue[0] && now - this.queue[0].at >= late) this.feels(this.queue.shift()!);
    this.warm(dt);
    if (this.opening) return this.waitFor(now);
    this.moving = this.app.tick(dt);
    if (this.moving || this.due) this.draw();
  }

  private draw() {
    this.due = false;
    const { c, w, h } = this.phone;
    c.save();
    this.app.draw();
    c.restore();
    if (this.feel.colours.few) fewColours(c, w, h);
  }

  private feels({ kind, x, y }: Touch) {
    if (this.opening) return;
    this.due = true;
    this.app.touch(kind, x, y);
  }

  private warm(dt: number) {
    const before = this.minutes;
    if (this.app.load && !this.opening) this.minutes += dt * MINUTES * this.app.load;
    else this.minutes = Math.max(0, this.minutes - dt * MINUTES * COOLS);
    if (Math.floor(before * 4) !== Math.floor(this.minutes * 4)) this.onChange?.();
  }

  /** While something is read from the storage, Selwick sews a seam. */
  private waitFor(now: number) {
    const { id, since, takes } = this.opening!;
    const share = Math.min(1, (now - since) / takes);
    if (share >= 1) {
      this.opening = null;
      const kept = this.kept.find((k) => k.id === id);
      this.kept = this.kept.filter((k) => k !== kept);
      kept?.app.wake?.();
      return this.show(id, kept?.app ?? apps[id].open(this.phone));
    }
    const { c, w, h, u, dress } = this.phone;
    c.fillStyle = dress.dark ? dress.tone(0.14, 0.5) : '#f6f0e2';
    c.fillRect(0, 0, w, h);
    write(c, apps[id].name, w / 2, h * 0.48, 9 * u, {
      weight: dress.bold,
      colour: dress.ink,
      align: 'center',
    });
    const [from, wide] = [w / 2 - 30 * u, 60 * u];
    stitches(c, [from, h * 0.58], [from + wide * share, h * 0.58], 1.6 * u, dress.dye(0));
    if (this.feel.colours.few) fewColours(c, w, h);
  }
}
