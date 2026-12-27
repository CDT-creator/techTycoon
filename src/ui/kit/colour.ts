import type { Hex } from '../../design/types';

const BLACK: Hex = '#17181a';
const WHITE: Hex = '#ffffff';

/** Hue 0 to 360, saturation and value 0 to 1. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

/** Reads "#abc", "abc" or "AABBCC". Null when it is not a colour. */
export function parseHex(text: string): Hex | null {
  const raw = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(raw)) return `#${raw}`;
  if (/^[0-9a-f]{3}$/.test(raw)) return `#${[...raw].map((c) => c + c).join('')}`;
  return null;
}

const channels = (hex: Hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** A channel as light, which is what adds up, and not as it is written. */
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function luminance(hex: Hex): number {
  const [r, g, b] = channels(hex).map(linear);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: Hex, b: Hex): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}

/** Black or white, whichever reads better on this colour. */
export function onColour(hex: Hex): Hex {
  return contrast(hex, BLACK) >= contrast(hex, WHITE) ? BLACK : WHITE;
}

/** How much colour there is to a colour: 0 for black, grey and white, about 0.3 at most (OKLCH chroma). */
export function chroma(hex: Hex): number {
  const [r, g, b] = channels(hex).map(linear) as [number, number, number];
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return Math.hypot(1.978 * l - 2.4286 * m + 0.4506 * s, 0.026 * l + 0.7828 * m - 0.8087 * s);
}
/** Black, grey or nearly so: a button in it looks switched off in a dark room, however much it is lifted. */
export const isDull = (hex: Hex) => chroma(hex) < 0.045 && luminance(hex) < 0.6;

export function hexToHsv(hex: Hex): Hsv {
  const [r, g, b] = channels(hex);
  const v = Math.max(r, g, b);
  const range = v - Math.min(r, g, b);
  if (range === 0) return { h: 0, s: 0, v };
  const sixth =
    v === r ? ((g - b) / range + 6) % 6 : v === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return { h: sixth * 60, s: range / v, v };
}

export function hsvToHex({ h, s, v }: Hsv): Hex {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    const c = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}
