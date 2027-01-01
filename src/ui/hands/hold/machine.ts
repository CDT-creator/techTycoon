import { buzz } from '../../../app/buzz';
import type { PhoneDesign } from '../../../design/types';
import { lookIn } from '../../../design/selwick';
import { roomOn, unitOf } from '../../../three/phone/fronts/face';
import type { AppId } from './apps';
import { type App, apps, type Report } from './apps';
import { dressOf } from './dress';
import { degreesAt, type Feel, paceAt, warmthAfter } from './feel';
import { fewColours } from './few';
import { openHome } from './home';
import { openLock } from './lock';
import { Pace } from './pace';
import type { Sheet } from './page';
import { stitches, write } from './dress';
import { holeShare, homeKeys } from './stand';

/** What an app gets from the phone it runs on. */
export interface Phone extends Sheet {
  design: PhoneDesign;
  feel: Feel;
  /** It lies on its side now, its top to the left. Only for what is said to lie in `apps`. */
  lies: boolean;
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
/** From so many degrees on nobody holds it without a remark. It is said again once it has cooled down by so many. */
const HOT = 40;
const COOLED = 3;
/** Shorter screens than this share of their width look no different when they lie. */
const TALL = 1.4;
/** A swipe up begins this near the lower edge and goes this far, in units. */
const SWIPE = { from: 7, far: 18 };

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
  private pace = new Pace();
  private due = true;
  private moving = true;
  private minutes = 0;
  private paused = false;
  private frozen = 0;
  private hot = false;
  /** The cable as the frame last heard of it. */
  private told: App['cable'];
  /** The player holds their own phone sideways. */
  private sideways = false;
  /** Without a key that leads home, a swipe up from the lower edge does. This is where one began. */
  private readonly swipes: boolean;
  private swipe: number | null = null;
  /** Told whenever the frame has something new to write. */
  onChange: (() => void) | null = null;
  onDone: ((report: Report) => void) | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    design: PhoneDesign,
    readonly feel: Feel,
  ) {
    const few = feel.colours.few;
    const c = canvas.getContext('2d', { alpha: false, willReadFrequently: few })!;
    this.phone = {
      c,
      ...sheetOf(canvas, design, false),
      dress: dressOf(lookIn(design).id, design),
      design,
      feel,
      lies: false,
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
    this.swipes = !homeKeys(design).length;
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
  /** Whether it lies on its side: when the player's own phone does, and what runs on it can. */
  get lies() {
    return this.phone.lies;
  }
  /** Whether what runs on it would lie down with the player's phone. */
  get mayLie() {
    return !!appOf(this.at)?.lies;
  }
  /** What is to be plugged in, or is. */
  get cable() {
    return this.opening ? undefined : this.app.cable;
  }
  /** Pictures a second just now. */
  get frames() {
    const { frames, gameFrames } = this.feel;
    return Math.max(8, Math.round((this.app.load ? gameFrames : frames) * this.phone.pace()));
  }

  start() {
    this.paused = false;
    this.pace.begin(performance.now());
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

  /** Where a finger is, in shares of the picture as the player sees it. */
  touch(kind: Touch['kind'], x: number, y: number) {
    const { w, h } = this.phone;
    this.queue.push({ kind, x: x * w, y: y * h, at: performance.now() });
    this.wake();
  }
  /** A key with a letter is pressed. */
  type(cap: string) {
    this.app.type?.(cap);
    this.phone.wake();
  }
  plugIn() {
    this.app.plugIn?.();
    this.phone.wake();
  }
  /** The player has turned their own phone. */
  turn(sideways: boolean) {
    if (sideways === this.sideways) return;
    this.sideways = sideways;
    this.lay();
    this.phone.wake();
  }
  /** Lays the phone down or stands it up, for what is on it. What runs on it goes on. */
  private lay() {
    const { design, lies: before } = this.phone;
    const tall = this.canvas.height >= TALL * this.canvas.width;
    const lies = this.sideways && tall && this.mayLie;
    if (lies === before) return;
    Object.assign(this.phone, sheetOf(this.canvas, design, lies), { lies });
    this.queue = [];
    this.onChange?.();
  }

  /** Opens an app. The first time it has to be read, later it may still be there. */
  open(id: AppId) {
    if (this.at === id) return;
    this.leave();
    const kept = this.kept.some((k) => k.id === id);
    const takes = this.feel.opens * apps[id].size * (kept ? KEPT : 1);
    this.opening = { id, since: performance.now(), takes: Math.max(90, takes) };
    this.lay();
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
    this.lay();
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
    const dt = this.pace.next(now, 1000 / this.frames);
    if (dt !== null) this.picture(now, dt);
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
    if (this.cable === this.told) return;
    this.told = this.cable;
    this.onChange?.();
  }

  private draw() {
    this.due = false;
    this.paint(() => {
      this.app.draw();
      if (this.swipes && this.place !== 'lock' && this.place !== 'off') this.drawBar();
    });
  }
  /** Runs some drawing the way up that the player sees it. The glass itself never turns. */
  private paint(draw: () => void) {
    const { width, height } = this.canvas;
    const { c, lies } = this.phone;
    c.save();
    if (lies) c.transform(0, 1, -1, 0, width, 0);
    draw();
    c.restore();
    if (this.feel.colours.few) fewColours(c, width, height);
  }
  /** Where a finger may push the page away. */
  private drawBar() {
    const { c, w, h, u } = this.phone;
    const [wide, tall] = [34 * u, 1.2 * u];
    c.beginPath();
    c.roundRect((w - wide) / 2, h - 3 * u, wide, tall, tall / 2);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fill();
    c.lineWidth = Math.max(1, 0.25 * u);
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.stroke();
  }

  private feels({ kind, x, y }: Touch) {
    if (this.opening) return;
    this.due = true;
    const { h, u } = this.phone;
    if (kind === 'down') this.swipe = this.swipes && y > h - SWIPE.from * u ? y : null;
    this.app.touch(kind, x, y);
    if (kind !== 'up') return;
    if (this.swipe !== null && this.swipe - y > SWIPE.far * u) this.home();
    this.swipe = null;
  }

  private warm(dt: number) {
    const before = this.minutes;
    if (this.app.load && !this.opening) this.minutes += dt * MINUTES * this.app.load;
    else this.minutes = Math.max(0, this.minutes - dt * MINUTES * COOLS);
    if (Math.floor(before * 4) !== Math.floor(this.minutes * 4)) this.onChange?.();
    const degrees = degreesAt(this.warmth, this.feel.heat);
    if (!this.hot && degrees >= HOT) buzz('warm');
    this.hot = degrees >= HOT || (this.hot && degrees > HOT - COOLED);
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
    this.paint(() => {
      c.fillStyle = dress.dark ? dress.tone(0.14, 0.5) : '#f6f0e2';
      c.fillRect(0, 0, w, h);
      write(c, apps[id].name, w / 2, h * 0.48, 9 * u, {
        weight: dress.bold,
        colour: dress.ink,
        align: 'center',
      });
      const [from, wide] = [w / 2 - 30 * u, 60 * u];
      const y = h * 0.48 + 9 * u;
      stitches(c, [from, y], [from + wide * share, y], 1.6 * u, dress.dye(0));
    });
  }
}

/** What is open, if that is an app. */
const appOf = (at: Place) => (at in apps ? apps[at as AppId] : null);

/** The room on the glass, upright or on its side. */
function sheetOf({ width, height }: HTMLCanvasElement, design: PhoneDesign, lies: boolean) {
  const { eyelet, corner } = roomOn(design);
  const hole = holeShare(design) * height;
  const line = corner.y * width;
  const u = unitOf(width, height);
  return {
    w: lies ? height : width,
    h: lies ? width : height,
    u,
    left: lies ? hole : 0,
    top: lies ? 0 : Math.max(hole, line + 3.4 * u),
    strip: { from: eyelet ? eyelet * width + 5 * u : 5 * u, to: corner.x * width, y: line },
  };
}
