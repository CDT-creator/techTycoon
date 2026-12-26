import { type BufferGeometry, Float32BufferAttribute } from 'three';

type Light = (x: number, y: number, z: number, nz: number) => number;

/**
 * Gives a geometry made from a drawn shape what the paper materials need: grain
 * laid flat from whichever side each point faces, and how much light reaches it.
 */
export function paperUv(g: BufferGeometry, light: Light = () => 1): BufferGeometry {
  const at = g.getAttribute('position');
  const facing = g.getAttribute('normal');
  const uv = new Float32Array(at.count * 2);
  const shade = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const [nx, ny, nz] = [facing.getX(i), facing.getY(i), facing.getZ(i)];
    const up = Math.abs(nz) > 0.6;
    uv[i * 2] = (up || Math.abs(ny) > Math.abs(nx) ? x : y) * 10;
    uv[i * 2 + 1] = (up ? y : z) * 10;
    shade.fill(light(x, y, z, nz), i * 3, i * 3 + 3);
  }
  g.setAttribute('uv1', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(shade, 3));
  return g;
}
