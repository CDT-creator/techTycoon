import type { Hex } from '../../design/types';

type Rgb = [number, number, number];

const parse = (hex: Hex): Rgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const write = (c: Rgb): Hex =>
  `#${c
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

export const mix = (a: Hex, b: Hex, t: number): Hex => {
  const [p, q] = [parse(a), parse(b)];
  return write(p.map((v, i) => v + (q[i]! - v) * t) as Rgb);
};
/** Transparent ink over coloured paper. */
export const multiply = (a: Hex, b: Hex): Hex => {
  const [p, q] = [parse(a), parse(b)];
  return write(p.map((v, i) => (v * q[i]!) / 255) as Rgb);
};
export const luminance = (hex: Hex): number => {
  const [r, g, b] = parse(hex).map((v) => (v / 255) ** 2.2) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Hex, b: Hex): number => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** The wanted ink if it can be read, else black or white. */
export const readable = (wanted: Hex, ground: Hex, least = 2.4): Hex => {
  if (contrast(wanted, ground) >= least) return wanted;
  return luminance(ground) > 0.24 ? '#1b1b1d' : '#ffffff';
};
