import { Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';
import type { PhoneDesign } from '../../../design/types';

/** Centimetres of bench round the phone that its shadow can reach. */
const REACH = 5;

/**
 * The dark pool where a phone stands on the bench: close and black under its edge,
 * then long and faint on the side away from the lamp.
 */
export function floorShadow({ width, height, thickness }: PhoneDesign['body']): Mesh {
  const half = new Vector2(width / 20, thickness / 20);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { body: { value: half } },
    vertexShader: `varying vec2 at;
      void main() {
        at = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec2 at;
      uniform vec2 body;
      void main() {
        vec2 p = at;
        float close = length(max(abs(p) - body, 0.0));
        p.x *= p.x > 0.0 ? 0.62 : 1.0;
        float far = length(max(abs(p) - body, 0.0));
        float dark = 0.78 * exp(-close * close * 9.0) + 0.42 * exp(-far * far * 0.42);
        vec2 edge = smoothstep(${REACH.toFixed(1)}, ${(REACH * 0.6).toFixed(1)}, abs(at) - body);
        gl_FragColor = vec4(0.045, 0.022, 0.008, min(0.92, dark) * edge.x * edge.y);
      }`,
  });
  const size = new Vector2((half.x + REACH) * 2, (half.y + REACH) * 2);
  const shadow = new Mesh(new PlaneGeometry(size.x, size.y), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -height / 20;
  shadow.renderOrder = -5;
  return shadow;
}
