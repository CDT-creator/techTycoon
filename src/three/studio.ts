import { point } from '../app/turn';
import {
  BackSide,
  Box3,
  Group,
  Mesh,
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

/** Where the camera looks. Angles in radians, lengths in centimetres. */
export interface View {
  yaw: number;
  pitch: number;
  distance: number;
  /** Shift of the target to the right of the screen, and up. */
  x: number;
  y: number;
  /** Width over height of the area that has to stay in view. Suits an upright phone unless given. */
  aspect?: number;
}
export type Quality = 'auto' | 'low' | 'medium' | 'high';
export interface StudioStats {
  fps: number;
  pixelRatio: number;
  triangles: number;
  calls: number;
}

export const HOME_VIEW: View = { yaw: -0.5, pitch: 0.12, distance: 41, x: 0, y: 0 };

const FIELD = 24;
/** Height seen at a distance of 1. */
const SEEN = 2 * Math.tan((FIELD / 2) * (Math.PI / 180));
const UPRIGHT = 0.52;

/** The distance at which a `width` by `height` centimetre area fits, however tall the screen is. */
export const fit = (width: number, height: number) => Math.max(width / UPRIGHT, height) / SEEN;

/** A view from the given angle, with a point of the subject in the middle of a `width` by `height` area. */
export function aim(
  point: Vector3,
  yaw: number,
  pitch: number,
  width: number,
  height: number,
): View {
  const right = point.x * Math.cos(yaw) - point.z * Math.sin(yaw);
  const towards = point.x * Math.sin(yaw) + point.z * Math.cos(yaw);
  return {
    yaw,
    pitch,
    distance: height / SEEN + towards / Math.cos(pitch),
    aspect: width / height,
    x: right,
    y: point.y - towards * Math.tan(pitch),
  };
}

/** Room taken by panels on each side of the picture, in pixels. */
export interface Padding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
const NO_PADDING: Padding = { top: 0, bottom: 0, left: 0, right: 0 };

/** How a place lights the product standing in it. */
export interface Mood {
  /** Colour of the key light. */
  light: string;
  /** How much of the room shows as a shadow and a pool of light behind the product, 0 to 1. */
  wall: number;
}
const DAYLIGHT: Mood = { light: '#ffffff', wall: 1 };

/** Points the camera, keeping the subject centred between the panels. */
export function placeCamera(
  cam: PerspectiveCamera,
  view: View,
  size: { w: number; h: number },
  padding: Padding = NO_PADDING,
) {
  const { w, h } = size;
  const free = Math.max(80, h - padding.top - padding.bottom);
  const across = Math.max(80, w - padding.left - padding.right);
  // Fit by the free height, or by width when that is tighter.
  const d = view.distance * (h / free) * Math.max(1, (free / across) * (view.aspect ?? UPRIGHT));
  const { yaw, pitch, x, y } = view;
  const target = new Vector3(x * Math.cos(yaw), y, -x * Math.sin(yaw));
  cam.position.set(
    target.x + d * Math.sin(yaw) * Math.cos(pitch),
    target.y + d * Math.sin(pitch),
    target.z + d * Math.cos(yaw) * Math.cos(pitch),
  );
  cam.lookAt(target);
  cam.fov = FIELD;
  cam.aspect = w / h;
  // As tight as it can be, so print and seams a hair above the surface never flicker.
  cam.near = Math.max(d * 0.1, d - 45);
  cam.far = d + 90;
  cam.setViewOffset(
    w,
    h,
    (padding.right - padding.left) / 2,
    (padding.bottom - padding.top) / 2,
    w,
    h,
  );
  cam.updateMatrixWorld();
}

/**
 * The lights, as they would look from where the product stands: soft boxes in a
 * dim room. Directions are in degrees from the camera, so 0 is behind the
 * photographer and 180 behind the product. This is what metal and glass reflect.
 */
interface SoftBox {
  /** Middle: degrees round to the right, degrees up. */
  at: [number, number];
  /** Half the width and height, in degrees. */
  size: [number, number];
  /** How far the edge takes to fade, in degrees. */
  soft: number;
  power: number;
  /** Degrees the box is turned by. */
  tilt?: number;
}
const LIGHTS: SoftBox[] = [
  // A large scrim up and to the left. Only its soft lower edge shows in upright glass.
  { at: [-30, 58], size: [50, 16], soft: 26, power: 0.55, tilt: 6 },
  // A wide, soft glow behind the photographer, so faces turned to the camera are never dull.
  { at: [0, 16], size: [44, 12], soft: 22, power: 0.62 },
  // Slanted windows for the front and back to turn through: a bright slash, then a softer glow.
  { at: [-60, 2], size: [5, 70], soft: 2.5, power: 0.5, tilt: 30 },
  { at: [-73, 2], size: [18, 70], soft: 5, power: 0.6, tilt: 30 },
  { at: [51, 2], size: [5, 70], soft: 2.5, power: 0.75, tilt: -30 },
  { at: [64, 2], size: [18, 70], soft: 5, power: 0.75, tilt: -30 },
  // Strip lights that draw a bright line down each edge.
  { at: [-97, 4], size: [4, 58], soft: 3, power: 4.4 },
  { at: [92, 0], size: [3.5, 58], soft: 2.5, power: 4.6 },
  { at: [-144, 10], size: [8, 48], soft: 5, power: 3 },
  { at: [140, 8], size: [9, 48], soft: 5, power: 2.8 },
  // Overhead bank and a low reflector for the top and bottom.
  { at: [0, 86], size: [180, 12], soft: 8, power: 2.6 },
  { at: [0, -60], size: [70, 8], soft: 6, power: 1.5 },
];

function lightRoom(): Scene {
  const room = new Scene();
  const boxes = LIGHTS.map(
    ({ at, size, soft, power, tilt = 0 }) =>
      `light += box(p, vec2(${at.map(float)}), vec2(${size.map(float)}), ${float(soft)}, ${float(tilt)}) * ${float(power)};`,
  );
  const material = new ShaderMaterial({
    side: BackSide,
    vertexShader: `varying vec3 dir;
      void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 dir;
      float box(vec2 p, vec2 at, vec2 size, float soft, float tilt) {
        vec2 d = vec2(mod(p.x - at.x + 180.0, 360.0) - 180.0, p.y - at.y);
        float c = cos(radians(tilt)), s = sin(radians(tilt));
        d = abs(mat2(c, -s, s, c) * d) - size;
        vec2 inside = 1.0 - smoothstep(-soft, soft, d);
        return inside.x * inside.y;
      }
      void main() {
        vec3 n = normalize(dir);
        vec2 p = vec2(degrees(atan(n.x, n.z)), degrees(asin(clamp(n.y, -1.0, 1.0))));
        float light = mix(0.2, 0.36, smoothstep(-30.0, 40.0, p.y));
        ${boxes.join('\n')}
        gl_FragColor = vec4(vec3(light), 1.0);
      }`,
  });
  room.add(new Mesh(new SphereGeometry(5, 48, 32), material));
  return room;
}
const float = (n: number) => n.toFixed(3);

/** Lights a scene so that colours read true and edges stay visible on any backdrop. */
export class Lighting {
  private environment: Texture;
  /** Close enough that its light falls off across the product. */
  private key = new PointLight(0xffffff, 1000);

  constructor(
    renderer: WebGLRenderer,
    private scene: Scene,
  ) {
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0, 0);
    const pmrem = new PMREMGenerator(renderer);
    const room = lightRoom();
    this.environment = pmrem.fromScene(room).texture;
    pmrem.dispose();
    room.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
    scene.environment = this.environment;
    scene.add(this.key);
  }

  /** The lights stay with the photographer: it is the product that turns. */
  follow(yaw: number) {
    this.scene.environmentRotation.set(0, yaw, 0);
    this.key.position.set(-15, 16, 13).applyAxisAngle(this.key.up, yaw);
  }

  tint(colour: string) {
    this.key.color.set(colour);
  }

  dispose() {
    this.environment.dispose();
  }
}

/** A soft shadow on the backdrop behind the subject, and a faint pool of light around it. */
class Backdrop {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  /** How much of the shadow and the pool of light shows. */
  wall = 1;
  private box = new Box3();
  private uniforms = {
    /** The outline of a box is where three strips cross: direction across each, and half its width. */
    strips: { value: [new Vector3(), new Vector3(), new Vector3()] },
    reach: { value: new Vector2() },
    spread: { value: 1 },
    strength: { value: 1 },
    pool: { value: 1 },
  };

  constructor() {
    const material = new ShaderMaterial({
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader: `varying vec2 at;
        void main() {
          at = position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `varying vec2 at;
        uniform vec3 strips[3];
        uniform vec2 reach;
        uniform float spread;
        uniform float strength;
        uniform float pool;
        float erf(float x) {
          float a = abs(x);
          float t = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
          t *= t;
          return sign(x) * (1.0 - 1.0 / (t * t));
        }
        float shadow(vec2 p, float blur) {
          float all = 1.0;
          for (int i = 0; i < 3; i++) {
            float d = dot(p, strips[i].xy);
            all *= 0.5 * (erf((d + strips[i].z) / blur) - erf((d - strips[i].z) / blur));
          }
          return all;
        }
        void main() {
          float wide = shadow(at - vec2(0.1, -0.22) * spread, 0.42 * spread);
          float close = shadow(at - vec2(0.03, -0.07) * spread, 0.13 * spread);
          float shade = strength * (1.0 - (1.0 - 0.32 * wide) * (1.0 - 0.2 * close));
          float far = length(at / (reach + spread * 1.6));
          float glow = 0.17 * pool * exp(-far * far * 1.5) * (1.0 - smoothstep(1.2, 1.9, far));
          // A little noise hides the steps between close shades.
          float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          float light = max(0.0, glow * (1.0 - shade) + grain);
          gl_FragColor = vec4(vec3(light), clamp(1.0 - (1.0 - glow) * (1.0 - shade) + grain, light, 1.0));
        }`,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
  }

  /** Puts the shadow just behind the subject, square to the camera. */
  follow(subject: Object3D | undefined, camera: PerspectiveCamera) {
    if (subject) this.measure(subject);
    this.mesh.visible = !!subject && !this.box.isEmpty();
    if (!subject || !this.mesh.visible) return;
    const [right, up, back] = [new Vector3(), new Vector3(), new Vector3()];
    camera.matrixWorld.extractBasis(right, up, back);
    const middle = this.box.getCenter(new Vector3());
    middle.sub(subject.position).applyQuaternion(subject.quaternion).add(subject.position);
    const half = this.box.getSize(new Vector3()).multiplyScalar(0.5);
    const edges = [
      new Vector3(half.x, 0, 0),
      new Vector3(0, half.y, 0),
      new Vector3(0, 0, half.z),
    ].map((edge) => edge.applyQuaternion(subject.quaternion));
    // Half of each side of the box, as it looks from the camera.
    const sides = edges.map((edge) => new Vector2(edge.dot(right), edge.dot(up)));
    const reachOf = (x: number, y: number) =>
      sides.reduce((sum, side) => sum + Math.abs(side.x * x + side.y * y), 0);
    sides.forEach((side, i) => {
      const length = side.length();
      const [x, y] = length > 1e-4 ? [-side.y / length, side.x / length] : [1, 0];
      this.uniforms.strips.value[i]!.set(x, y, reachOf(x, y));
    });
    const [w, h] = [reachOf(1, 0), reachOf(0, 1)];
    const depth = edges.reduce((sum, edge) => sum + Math.abs(edge.dot(back)), 0);
    const spread = Math.min(3.2, Math.min(w, h) * 0.9 + 0.6);
    this.uniforms.reach.value.set(w, h);
    this.uniforms.spread.value = spread;
    this.uniforms.strength.value = (subject.userData.wallShadow ?? 1) * this.wall;
    this.uniforms.pool.value = this.wall;
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.scale.set((w + spread * 2) * 4, (h + spread * 2) * 4, 1);
    this.mesh.position.copy(middle).addScaledVector(back, -depth - spread * 0.4);
  }

  /** Fits the box as if the subject had not been turned, so it stays as slim as the subject. */
  private measure(subject: Object3D) {
    const turn = subject.quaternion.clone();
    subject.quaternion.identity();
    this.box.setFromObject(subject);
    subject.quaternion.copy(turn);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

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
  onStats: ((s: StudioStats) => void) | null = null;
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
    this.lighting = new Lighting(this.renderer, this.scene);
    this.scene.add(this.backdrop.mesh, this.stage);

    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(canvas);
    this.listen();
    this.resize();
  }

  /**
   * Show an object. It can call `userData.redraw` when it changes by itself, and
   * set `userData.wallShadow` from 0 to 1 to say how much shadow falls behind it.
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
    this.invalidate();
  }

  look(view: Partial<View>, instant = false) {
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

  setQuality(q: Quality) {
    this.quality = q;
    const max = devicePixelRatio || 1;
    this.ratio = {
      auto: Math.min(max, 2),
      low: 1,
      medium: Math.min(max, 1.5),
      high: Math.min(max, 3),
    }[q];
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
    this.lighting.follow(this.view.yaw);
    this.backdrop.follow(this.stage.children[0], this.camera);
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
  }

  private zoom(factor: number) {
    const furthest = Math.max(this.home.distance * 1.5, HOME_VIEW.distance);
    this.goal.distance = Math.min(furthest, Math.max(CLOSEST, this.goal.distance * factor));
  }
}

const CLOSEST = 8;
const clampPitch = (p: number) => Math.max(-1.25, Math.min(1.25, p));
