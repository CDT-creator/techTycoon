import {
  Box3,
  Color,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';

/** How much brighter the wall is lit behind a black product, so its outline shows in a dark room. */
const HALO = 2.8;

/** A soft shadow on the backdrop behind the subject, and a faint pool of light around it. */
export class Backdrop {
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
    /** Colour of the light on the wall. */
    lamp: { value: new Color('#ffffff') },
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
        uniform vec3 lamp;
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
          gl_FragColor = vec4(lamp * light, clamp(1.0 - (1.0 - glow) * (1.0 - shade) + grain, light, 1.0));
        }`,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
  }

  tint(colour: string) {
    // This wall is painted as it is seen, not worked out from light.
    this.uniforms.lamp.value.set(colour).convertLinearToSRGB();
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
    this.uniforms.pool.value = this.wall + (subject.userData.dark ?? 0) * HALO;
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
