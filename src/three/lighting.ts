import {
  BackSide,
  Mesh,
  NeutralToneMapping,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Vector3,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

/** How a place lights the product standing in it. */
export interface Mood {
  /** Colour of the key light. */
  light: string;
  /** How much of the room shows as a shadow and a pool of light behind the product, 0 to 1. */
  wall: number;
  /** Colour of the light on the wall behind it. White unless given. */
  lamp?: string;
}
export const DAYLIGHT: Mood = { light: '#ffffff', wall: 1 };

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

/** How much more light a black product gets to reflect. */
const SHEEN = 0.5;

/** How strong the one lamp is that is not a picture. */
const KEY = 1000;

/** Lights a scene so that colours read true and edges stay visible on any backdrop. */
export class Lighting {
  private environment?: WebGLRenderTarget;
  /** Close enough that its light falls off across the product. */
  private key = new PointLight(0xffffff, KEY);

  constructor(
    private renderer: WebGLRenderer,
    private scene: Scene,
  ) {
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0, 0);
    this.renew();
    scene.add(this.key);
  }

  /** Draws the soft boxes for metal and glass to reflect. Again when the graphics chip has lost them. */
  renew() {
    this.environment?.dispose();
    const pmrem = new PMREMGenerator(this.renderer);
    const room = lightRoom();
    this.environment = pmrem.fromScene(room);
    pmrem.dispose();
    room.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
    this.scene.environment = this.environment.texture;
  }

  /**
   * The lights stay with the photographer: it is the product that turns. A `dark` one
   * shows nothing but reflections, so there the lights are turned up, as a photographer would.
   */
  follow(yaw: number, dark = 0) {
    this.scene.environmentIntensity = 1 + dark * SHEEN;
    this.scene.environmentRotation.set(0, yaw, 0);
    this.key.position.set(-15, 16, 13).applyAxisAngle(this.key.up, yaw);
    this.key.intensity = KEY;
  }

  /**
   * For one picture, a lamp held close beside something, so that its light falls off across it. `fill` is what is left
   * of the light all round. Paint without a shine shows its shape by nothing else.
   */
  rake(from: Vector3, power: number, fill: number) {
    this.key.position.copy(from);
    this.key.intensity = power;
    this.key.updateMatrixWorld();
    this.scene.environmentIntensity *= fill;
  }

  tint(colour: string) {
    this.key.color.set(colour);
  }

  dispose() {
    this.environment?.dispose();
  }
}
