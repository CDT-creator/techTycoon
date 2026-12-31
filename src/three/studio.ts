import { type Object3D, PerspectiveCamera, Group, Scene, type Vector3, WebGLRenderer } from 'three';
import { calmMotion } from '../app/motion';
import { appRoom, point, watchRoom } from '../app/turn';
import { Backdrop } from './backdrop';
import { DAYLIGHT, Lighting, type Mood } from './lighting';
import { Sharpness } from './sharpness';
import {
  FIELD,
  HOME_VIEW,
  NO_PADDING,
  type Padding,
  placeCamera,
  UPRIGHT,
  type View,
} from './view';

export { Lighting, type Mood } from './lighting';
export { aim, fit, HOME_VIEW, type Padding, placeCamera, type View } from './view';

export type Quality = 'auto' | 'low' | 'medium' | 'high';

/**
 * The photo set. Owns the renderer and the camera, turns the subject by touch,
 * and only draws when something has changed.
 */
export class Studio {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(FIELD);
  /** Put the product in here. */
  readonly stage = new Group();
  /** Called before each drawn frame; return true to keep animating. */
  onFrame: ((dt: number) => boolean) | null = null;
  /** Told when the device takes the picture away, and when it gives it back. */
  onAway: ((away: boolean) => void) | null = null;
  /** Told after every picture, while the camera stands where it was taken from. For labels that follow a part. */
  readonly drawn = new Set<() => void>();
  interactive = true;

  private lighting: Lighting;
  private backdrop = new Backdrop();
  private view: View = { ...HOME_VIEW };
  private goal: View = { ...HOME_VIEW };
  /** The last view a screen asked for. A double tap goes back to it. */
  private home: View = { ...HOME_VIEW };
  private padding = NO_PADDING;
  private size = { w: 1, h: 1 };
  private dirty = true;
  private raf = 0;
  private last = 0;
  private pointers = new Map<number, { x: number; y: number }>();
  private spin = { yaw: 0, pitch: 0 };
  private pinch = 0;
  /** Pixels drawn for each one on the screen. Judged by how smoothly it runs, unless the player chose. */
  private sharpness = new Sharpness(1);
  private judging = true;
  private watch: ResizeObserver;
  private cleanups: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.lighting = new Lighting(this.renderer, this.scene);
    this.scene.add(this.backdrop.mesh, this.stage);

    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(canvas);
    this.cleanups.push(watchRoom(() => this.resize()));
    this.listen();
    this.setQuality('auto');
  }

  /**
   * Show an object. It can call `userData.redraw` when it changes by itself, and
   * set `userData.wallShadow` from 0 to 1 to say how much shadow falls behind it, and
   * `userData.dark` from 0 to 1 for how much light it swallows.
   */
  setSubject(object: Object3D | null) {
    for (const old of this.stage.children) delete old.userData.redraw;
    this.stage.clear();
    if (object) {
      this.stage.add(object);
      object.userData.redraw = () => this.invalidate();
    }
    this.invalidate();
  }

  /** Keep the subject centred in the part of the canvas the panels leave free. */
  setPadding(top: number, bottom: number, left = 0, right = 0) {
    const p = this.padding;
    if (p.top === top && p.bottom === bottom && p.left === left && p.right === right) return;
    this.padding = { top, bottom, left, right };
    this.invalidate();
  }

  /** Light the product as the place it stands in would. Without a mood, the bright photo set. */
  setMood(mood: Mood = DAYLIGHT) {
    this.lighting.tint(mood.light);
    this.backdrop.wall = mood.wall;
    this.backdrop.tint(mood.lamp ?? '#ffffff');
    this.invalidate();
  }

  /** Holds the lamp close beside something, for the picture that is about to be drawn. See `Lighting.rake`. */
  rake(from: Vector3, power: number, fill: number) {
    this.lighting.rake(from, power, fill);
  }

  /** Where a point of the scene lies in the picture that was drawn last, in the game's own pixels. */
  spotOf(point: Vector3): { x: number; y: number } {
    return this.through(this.camera, point);
  }
  /** Where it would lie in a picture from this view, with so much room taken by the panels. */
  spotFrom(view: View, padding: Padding, point: Vector3): { x: number; y: number } {
    const camera = new PerspectiveCamera();
    placeCamera(camera, view, this.size, padding);
    return this.through(camera, point);
  }
  private through(camera: PerspectiveCamera, point: Vector3) {
    const { x, y } = point.clone().project(camera);
    return { x: ((x + 1) / 2) * this.size.w, y: ((1 - y) / 2) * this.size.h };
  }

  /** Where the camera is, or is on its way to. */
  at(): View {
    return { ...this.goal };
  }

  look(view: Partial<View>, instant = calmMotion()) {
    const next: View = { ...this.goal, aspect: undefined, ...view };
    // Take the short way round.
    const turn = Math.PI * 2;
    next.yaw =
      this.view.yaw + ((((next.yaw - this.view.yaw + Math.PI) % turn) + turn) % turn) - Math.PI;
    this.goal = next;
    this.home = { ...next };
    this.spin = { yaw: 0, pitch: 0 };
    if (instant) this.view = { ...next };
    this.invalidate();
  }

  setQuality(quality: Quality) {
    const max = devicePixelRatio || 1;
    const ratio = {
      auto: Math.min(max, 2),
      low: 1,
      medium: Math.min(max, 1.5),
      high: Math.min(max, 3),
    }[quality];
    this.sharpness = new Sharpness(ratio);
    this.judging = quality === 'auto';
    this.resize();
  }

  invalidate() {
    this.dirty = true;
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.watch.disconnect();
    this.cleanups.forEach((f) => f());
    this.lighting.dispose();
    this.backdrop.dispose();
    this.renderer.dispose();
  }

  /** A new size empties the canvas, so it is drawn on at once: a slow device shows a gap for long. */
  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.size = { w, h };
    // On a large screen the whole game is enlarged, but the picture is not to get coarser.
    this.renderer.setPixelRatio(this.sharpness.ratio * appRoom().scale);
    this.renderer.setSize(w, h, false);
    this.draw();
  }

  private draw() {
    this.dirty = false;
    this.place();
    this.renderer.render(this.scene, this.camera);
    for (const tell of this.drawn) tell();
  }

  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    const real = now - this.last;
    this.last = now;
    const moving = this.advance(dt);
    const busy = this.onFrame?.(dt) ?? false;
    if (this.dirty || moving || busy) {
      if (this.judging && (moving || busy) && this.sharpness.timed(real, now)) this.resize();
      else this.draw();
    }
    // Something drawn this frame may already have asked for the next one.
    if (!this.raf && (moving || busy || this.pointers.size))
      this.raf = requestAnimationFrame(this.tick);
  };

  private advance(dt: number): boolean {
    if (!this.pointers.size) {
      this.goal.yaw += this.spin.yaw * dt;
      this.goal.pitch = clampPitch(this.goal.pitch + this.spin.pitch * dt);
      const drag = Math.exp(-dt * 3.2);
      this.spin.yaw *= drag;
      this.spin.pitch *= drag;
    }
    const k = 1 - Math.exp(-dt * 11);
    let far = Math.abs(this.spin.yaw) + Math.abs(this.spin.pitch) > 0.02;
    this.view.aspect ??= UPRIGHT;
    this.goal.aspect ??= UPRIGHT;
    for (const key of ['yaw', 'pitch', 'distance', 'x', 'y', 'aspect'] as const) {
      const d = this.goal[key]! - this.view[key]!;
      this.view[key]! += d * k;
      if (Math.abs(d) > (key === 'distance' ? 0.01 : 0.0006)) far = true;
    }
    return far;
  }

  private place() {
    placeCamera(this.camera, this.view, this.size, this.padding);
    const subject = this.stage.children[0];
    this.lighting.follow(this.view.yaw, subject?.userData.dark ?? 0);
    this.backdrop.follow(subject, this.camera);
  }

  /** Phones take the picture away between apps. What was drawn on the graphics chip is gone then. */
  private returned = () => {
    this.lighting.renew();
    this.resize();
    this.onAway?.(false);
  };

  private listen() {
    const el = this.canvas;
    el.style.touchAction = 'none';
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      options?: AddEventListenerOptions,
    ) => {
      el.addEventListener(type, fn, options);
      this.cleanups.push(() => el.removeEventListener(type, fn, options));
    };
    on('pointerdown', (e) => {
      if (!this.interactive) return;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // The pointer has already gone; dragging still works without capture.
      }
      this.pointers.set(e.pointerId, point(e));
      this.spin = { yaw: 0, pitch: 0 };
      this.pinch = 0;
      this.invalidate();
    });
    on('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const at = point(e);
      const dx = at.x - p.x;
      const dy = at.y - p.y;
      this.pointers.set(e.pointerId, point(e));
      if (this.pointers.size === 1) {
        this.goal.yaw -= dx * 0.009;
        this.goal.pitch = clampPitch(this.goal.pitch + dy * 0.007);
        this.spin = { yaw: -dx * 0.28, pitch: dy * 0.12 };
      } else {
        const [a, b] = [...this.pointers.values()];
        const gap = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (this.pinch) this.zoom(this.pinch / Math.max(gap, 1));
        this.pinch = gap;
      }
      this.invalidate();
    });
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      this.pinch = 0;
      this.invalidate();
    };
    on('pointerup', up);
    on('pointercancel', up);
    on(
      'wheel',
      (e) => {
        if (!this.interactive) return;
        e.preventDefault();
        this.zoom(Math.exp(e.deltaY * 0.001));
        this.invalidate();
      },
      { passive: false },
    );
    on('dblclick', () => this.interactive && this.look(this.home));
    const lost = () => this.onAway?.(true);
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', this.returned);
    this.cleanups.push(() => {
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', this.returned);
    });
  }

  private zoom(factor: number) {
    const furthest = Math.max(this.home.distance * 1.5, HOME_VIEW.distance);
    this.goal.distance = Math.min(furthest, Math.max(CLOSEST, this.goal.distance * factor));
  }
}

const CLOSEST = 8;
const clampPitch = (p: number) => Math.max(-1.25, Math.min(1.25, p));
