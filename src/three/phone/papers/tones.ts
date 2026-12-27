import { Color } from 'three';
import type { Hex } from '../../../design/types';

/**
 * Shades of one colour with even steps in brightness, whatever the hue.
 * `light` runs from 0 to 1 and `strength` multiplies how vivid it is. `turn`
 * moves the hue in degrees: up towards the nearest sunny hue, down towards the
 * nearest dusky one, which is how light and shade look outdoors.
 */
export type Tone = (light: number, strength?: number, turn?: number, alpha?: number) => string;

const encode = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
};

/** OKLab to screen colours, by Björn Ottosson's published matrices. */
function toRgb(l: number, chroma: number, hue: number): [number, number, number] {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}

export function tonesOf(colour: Hex): { tone: Tone; light: number } {
  const { r, g, b } = new Color(colour);
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const light = 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z;
  const u = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
  const v = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  const chroma = Math.hypot(u, v);
  const hue = Math.atan2(v, u);
  const degrees = ((hue * 180) / Math.PI + 360) % 360;
  const sunny = degrees > 105 && degrees < 290 ? -1 : 1;
  const tone: Tone = (l, strength = 1, turn = 0, alpha = 1) => {
    // Very light and very dark shades cannot be vivid; ease off before they clip.
    let c = chroma * strength * Math.min(1, 4.2 * l * (1.06 - l) * 1.1);
    const at = hue + (sunny * turn * Math.PI) / 180;
    let rgb = toRgb(l, c, at);
    for (let i = 0; i < 12 && rgb.some((p) => p < -0.004 || p > 1.004); i++)
      rgb = toRgb(l, (c *= 0.88), at);
    return `rgba(${rgb.map(encode).join(',')},${alpha})`;
  };
  return { tone, light };
}
