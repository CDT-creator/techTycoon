import {
  AmbientLight,
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';

/** Where the camera looks. Angles in radians, lengths in centimetres. */
export interface View {
  yaw: number;
  pitch: number;
  distance: number;
  x: number;
  y: number;
}
export type Quality = 'auto' | 'low' | 'medium' | 'high';
export interface StudioStats {
  fps: number;
  pixelRatio: number;
  triangles: number;
  calls: number;
}

export const HOME_VIEW: View = { yaw: -0.5, pitch: 0.12, distance: 34, x: 0, y: 0 };

/** Softboxes in a dark room: this is what metal and glass reflect. */
function lightRoom(): Scene {
  const room = new Scene();
  room.background = new Color(0.32, 0.32, 0.33);
  const panel = (
    w: number,
    h: number,
    pos: [number, number, number],
    power: number,
    tint = 0xffffff,
  ) => {
    const m = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: 2 }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(9, 5, [0, 9, 2], 6);
  panel(2.2, 11, [-9, 1, 4], 9);
  panel(1.2, 10, [9, 0, 3], 7, 0xfff4e8);
  panel(7, 7, [6, 3, 9], 1.6, 0xf4f8ff);
  panel(8, 1.1, [0, -3, 10], 2.4);
  panel(3, 9, [-8, 2, -7], 6);
  panel(2, 9, [8, 1, -8], 5);
  panel(14, 14, [0, -10, 0], 0.5);
  return room;
}

/**
 * The photo set. Owns the renderer and the camera, turns the subject by touch,
 * and only draws when something has changed.
 */
export class Studio {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(24, 1, 1, 400);
  /** Put the product in here. */
  readonly stage = new Group();
  /** Called before each drawn frame; return true to keep animating. */
  onFrame: ((dt: number) => boolean) | null = null;
  onStats: ((s: StudioStats) => void) | null = null;
  interactive = true;

  private view: View = { ...HOME_VIEW };
  private goal: View = { ...HOME_VIEW };
  private padding = { top: 0, bottom: 0 };
  private size = { w: 1, h: 1 };
  private dirty = true;
  private raf = 0;
  private last = 0;
  private pointers = new Map<number, { x: number; y: number }>();
  private spin = { yaw: 0, pitch: 0 };
  private pinch = 0;
  private quality: Quality = 'auto';
  private ratio = 1;
  private frames: number[] = [];
  private watch: ResizeObserver;
  private cleanups: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setClearColor(0, 0);

    const pmrem = new PMREMGenerator(this.renderer);
    const room = lightRoom();
    this.scene.environment = pmrem.fromScene(room, 0.02).texture;
    pmrem.dispose();
    room.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    this.scene.add(new HemisphereLight(0xffffff, 0x8a8a90, 0.35), new AmbientLight(0xffffff, 0.1));
    this.scene.add(this.stage);

    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(canvas);
    this.listen();
    this.resize();
  }

  setSubject(object: Object3D | null) {
    this.stage.clear();
    if (object) this.stage.add(object);
    this.invalidate();
  }

  /** Keep the subject centred in the part of the canvas the panels leave free. */
  setPadding(top: number, bottom: number) {
    if (this.padding.top === top && this.padding.bottom === bottom) return;
    this.padding = { top, bottom };
    this.invalidate();
  }

  look(view: Partial<View>, instant = false) {
    const next = { ...this.goal, ...view };
    // Take the short way round.
    const turn = Math.PI * 2;
    next.yaw = this.view.yaw + ((((next.yaw - this.view.yaw + Math.PI) % turn) + turn) % turn) - Math.PI;
    this.goal = next;
    this.spin = { yaw: 0, pitch: 0 };
    if (instant) this.view = { ...next };
    this.invalidate();
  }

  setQuality(q: Quality) {
    this.quality = q;
    const max = devicePixelRatio || 1;
    this.ratio = { auto: Math.min(max, 2), low: 1, medium: Math.min(max, 1.5), high: Math.min(max, 3) }[q];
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
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.size = { w, h };
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.invalidate();
  }

  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    const real = now - this.last;
    this.last = now;
    const moving = this.advance(dt);
    const busy = this.onFrame?.(dt) ?? false;
    if (this.dirty || moving || busy) {
      this.dirty = false;
      this.place();
      this.renderer.render(this.scene, this.camera);
      if (moving || busy) this.measure(real);
    }
    if (moving || busy || this.pointers.size) this.raf = requestAnimationFrame(this.tick);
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
    for (const key of ['yaw', 'pitch', 'distance', 'x', 'y'] as const) {
      const d = this.goal[key] - this.view[key];
      this.view[key] += d * k;
      if (Math.abs(d) > (key === 'distance' ? 0.01 : 0.0006)) far = true;
    }
    return far;
  }

  private place() {
    const { w, h } = this.size;
    const free = Math.max(80, h - this.padding.top - this.padding.bottom);
    const cam = this.camera;
    cam.aspect = w / h;
    // Fit by the free height, or by width when that is tighter.
    const wide = Math.max(1, (free / w) * 0.52);
    const d = this.view.distance * (h / free) * wide;
    const shift = (this.padding.bottom - this.padding.top) / 2;
    cam.setViewOffset(w, h, 0, shift, w, h);
    const { yaw, pitch, x, y } = this.view;
    const target = new Vector3(x * Math.cos(yaw), y, -x * Math.sin(yaw));
    cam.position.set(
      target.x + d * Math.sin(yaw) * Math.cos(pitch),
      target.y + d * Math.sin(pitch),
      target.z + d * Math.cos(yaw) * Math.cos(pitch),
    );
    cam.lookAt(target);
    cam.updateProjectionMatrix();
  }

  private measure(ms: number) {
    this.frames.push(ms);
    if (this.frames.length < 40) return;
    const sorted = this.frames.sort((a, b) => a - b);
    const typical = sorted[Math.floor(sorted.length / 2)]!;
    this.frames = [];
    const fps = Math.round(1000 / Math.max(typical, 1));
    if (this.quality === 'auto') {
      const max = Math.min(devicePixelRatio || 1, 2);
      const next = fps < 40 ? Math.max(1, this.ratio - 0.25) : this.ratio;
      if (next !== this.ratio && next <= max) {
        this.ratio = next;
        this.resize();
      }
    }
    const { triangles, calls } = this.renderer.info.render;
    this.onStats?.({ fps, pixelRatio: this.ratio, triangles, calls });
  }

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
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.spin = { yaw: 0, pitch: 0 };
      this.pinch = 0;
      this.invalidate();
    });
    on('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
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
    on('wheel', (e) => {
      if (!this.interactive) return;
      e.preventDefault();
      this.zoom(Math.exp(e.deltaY * 0.001));
      this.invalidate();
    }, { passive: false });
    on('dblclick', () => this.interactive && this.look(HOME_VIEW));
  }

  private zoom(factor: number) {
    this.goal.distance = Math.min(60, Math.max(9, this.goal.distance * factor));
  }
}

const clampPitch = (p: number) => Math.max(-1.25, Math.min(1.25, p));
