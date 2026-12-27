import { point } from '../../app/turn';
import type { PointerEvent } from 'react';
import { calmMotion } from './shared';
import {
  landing,
  nextStop,
  resist,
  type Sample,
  type SheetStop,
  sheetStops,
  speedOf,
  spring,
  type Stops,
  tame,
} from './snap';

interface Sizes {
  peek?: number;
  half: number;
  gap: number;
  scrollFrom: 'half' | 'full';
}
interface Listeners {
  onHeight(height: number): void;
  onStop(stop: SheetStop): void;
}
type Gesture = 'waiting' | 'sheet' | 'other';

/** Pixels before a press on the header counts as a drag rather than a tap. */
const SLOP = 6;

/**
 * Moves the sheet outside React, so following a finger costs one style change a
 * frame. The panel is always as tall as its tallest stop and slides on a
 * transform; only once it rests does the scrolling area shrink to what is in view.
 */
export class SheetMover {
  private panel: HTMLElement | null = null;
  private body: HTMLElement | null = null;
  private sizes: Sizes = { half: 0.5, gap: 72, scrollFrom: 'full' };
  private stops: Stops = { peek: 0, half: 0, full: 0 };
  private height = 0;
  private velocity = 0;
  private raf = 0;
  private last = 0;

  private gesture: Gesture = 'other';
  private start = { x: 0, y: 0, height: 0 };
  private samples: Sample[] = [];

  constructor(
    private stop: SheetStop,
    private listeners: Listeners,
  ) {}

  attach(panel: HTMLElement) {
    this.panel = panel;
    const [head, body] = [...panel.children] as [HTMLElement, HTMLElement];
    this.body = body;
    const watch = new ResizeObserver(() => this.fit());
    watch.observe(this.room());
    watch.observe(head);
    body.addEventListener('touchstart', this.touchStart, { passive: true });
    body.addEventListener('touchmove', this.touchMove, { passive: false });
    body.addEventListener('touchend', this.touchEnd);
    body.addEventListener('touchcancel', this.touchEnd);
    body.addEventListener('wheel', this.wheel, { passive: true });
    this.fit();
    return () => {
      watch.disconnect();
      this.halt();
      body.removeEventListener('touchstart', this.touchStart);
      body.removeEventListener('touchmove', this.touchMove);
      body.removeEventListener('touchend', this.touchEnd);
      body.removeEventListener('touchcancel', this.touchEnd);
      body.removeEventListener('wheel', this.wheel);
      document.documentElement.style.removeProperty('--toast-lift');
    };
  }

  setSizes(sizes: Sizes) {
    this.sizes = sizes;
    this.fit();
  }

  go(stop: SheetStop) {
    this.stop = stop;
    if (this.height === this.stops[stop]) return this.rest();
    this.moving();
    if (calmMotion()) {
      this.place(this.stops[stop]);
      return this.rest();
    }
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  step(direction: 1 | -1) {
    this.goAndTell(nextStop(this.stop, direction, this.stops));
  }

  /* The header: mouse, pen or finger. */
  press(e: PointerEvent) {
    if (e.button > 0) return;
    const at = point(e);
    this.begin(at.x, at.y, e.timeStamp);
  }
  pull(e: PointerEvent) {
    if (!e.buttons || this.gesture === 'other') return;
    if (this.gesture === 'waiting') {
      const dx = Math.abs(point(e).x - this.start.x);
      const dy = Math.abs(point(e).y - this.start.y);
      if (Math.max(dx, dy) < SLOP) return;
      this.gesture = dy > dx ? 'sheet' : 'other';
      if (this.gesture === 'other') return;
      // Taking the pointer also stops the button underneath from being pressed.
      e.currentTarget.setPointerCapture(e.pointerId);
      this.grab(point(e).y);
    }
    this.follow(point(e).y, e.timeStamp);
  }
  release(t: number) {
    if (this.gesture === 'sheet') {
      const speed = speedOf(this.samples, t);
      const stop = landing(this.height, speed, this.stops);
      this.velocity = tame(speed, this.stops[stop] - this.height);
      this.goAndTell(stop);
    }
    this.gesture = 'other';
  }

  /* The contents: fingers only, sharing them with the browser's own scrolling. */
  private touchStart = (e: TouchEvent) => {
    const finger = e.touches[0]!;
    const taken = e.touches.length > 1 || (e.target as Element).closest('[data-own-drag]');
    if (taken) this.gesture = 'other';
    else this.begin(point(finger).x, point(finger).y, e.timeStamp);
  };
  private touchMove = (e: TouchEvent) => {
    const finger = e.touches[0]!;
    if (this.gesture === 'waiting') {
      const dx = point(finger).x - this.start.x;
      const dy = point(finger).y - this.start.y;
      if (dx === 0 && dy === 0) return;
      const pullingDown = dy > 0 && this.body!.scrollTop <= 0;
      const upright = Math.abs(dy) > Math.abs(dx);
      this.gesture = upright && (!this.scrolls() || pullingDown) ? 'sheet' : 'other';
      if (this.gesture === 'sheet') this.grab(point(finger).y);
    }
    if (this.gesture !== 'sheet') return;
    if (e.cancelable) e.preventDefault();
    this.follow(point(finger).y, e.timeStamp);
  };
  private touchEnd = (e: TouchEvent) => this.release(e.timeStamp);
  private wheel = (e: WheelEvent) => {
    if (!this.scrolls() && !this.raf && Math.abs(e.deltaY) > 4) this.step(e.deltaY > 0 ? 1 : -1);
  };

  private begin(x: number, y: number, t: number) {
    this.gesture = 'waiting';
    this.start = { x, y, height: this.height };
    this.samples = [{ y, t }];
  }

  /** Take hold from here, so the few pixels spent deciding do not show as a jump. */
  private grab(y: number) {
    this.moving();
    this.start = { ...this.start, y, height: this.height };
  }

  private follow(y: number, t: number) {
    this.samples = [...this.samples.slice(-6), { y, t }];
    const { peek, full } = this.stops;
    this.place(resist(this.start.height + this.start.y - y, peek, full));
  }

  private goAndTell(stop: SheetStop) {
    this.go(stop);
    this.listeners.onStop(stop);
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const target = this.stops[this.stop];
    const next = spring({ at: this.height, velocity: this.velocity }, target, dt);
    this.velocity = next.velocity;
    const there = Math.abs(next.at - target) < 0.4 && Math.abs(next.velocity) < 12;
    this.place(there ? target : next.at);
    if (there) this.rest();
    else this.raf = requestAnimationFrame(this.frame);
  };

  private place(height: number) {
    this.height = height;
    this.panel!.style.transform = `translateY(${this.stops.full - height}px)`;
    this.listeners.onHeight(height);
  }

  private halt() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Stop any glide and let the contents fill the whole panel. */
  private moving() {
    this.halt();
    this.body!.style.marginBottom = '0px';
  }

  private rest() {
    this.raf = 0;
    this.velocity = 0;
    this.body!.style.marginBottom = `${this.stops.full - this.height}px`;
    this.panel!.toggleAttribute('data-scrolls', this.scrolls());
    // Toasts sit above the sheet, or low down over it when it fills the screen.
    const lift = this.stop === 'full' ? 0 : Math.round(this.height);
    document.documentElement.style.setProperty('--toast-lift', `${lift}px`);
  }

  private scrolls() {
    return this.stop === 'full' || (this.stop === 'half' && this.sizes.scrollFrom === 'half');
  }

  private room(): Element {
    return this.panel!.offsetParent ?? document.documentElement;
  }

  /** Work out the stops again after the screen or the header changes size. */
  private fit() {
    if (!this.panel) return;
    const head = (this.panel.firstElementChild as HTMLElement).offsetHeight;
    const { peek, half, gap } = this.sizes;
    const edge = parseFloat(getComputedStyle(this.panel).getPropertyValue('--safe-bottom')) || 0;
    this.stops = sheetStops(this.room().clientHeight, peek ?? head + edge, half, gap);
    this.panel.style.height = `${this.stops.full}px`;
    if (this.raf || this.gesture === 'sheet') return;
    this.place(this.stops[this.stop]);
    this.rest();
  }
}
