import { block, oval, type Pen, stroke } from './brushes';
import { paintHarbour } from './harbour';

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
/** Clean colours, skin in three shades and white: what buyers and reviewers look for. */
const PATCHES = [
  '#e5262b',
  '#f58a1f',
  '#ffd21f',
  '#2fae4e',
  '#1f9fd8',
  '#2f48c8',
  '#c63aa5',
  '#f0c3a2',
  '#b9784a',
  '#5a3826',
  '#ffffff',
];
const GREYS = 11;

/**
 * A picture made to find a screen out: a photograph for its colour, greys that run
 * into black for its contrast, and words and lines that get finer for its sharpness.
 */
export function paintTestCard(c: Pen, w: number, h: number) {
  const u = w / 100;
  const low = h * 0.56;
  c.fillStyle = '#000';
  c.fillRect(0, 0, w, h);

  c.save();
  c.beginPath();
  c.rect(0, 0, w, low);
  c.clip();
  // The lighthouse stands a little left of the middle, with its garden below.
  const scale = Math.max(w / 74, low / 110);
  c.translate(w * 0.42, low * 0.56);
  c.scale(scale, scale);
  c.translate(-12, 0);
  paintHarbour(c, (colour) => colour, true);
  c.restore();

  const bar = 7.5 * u;
  PATCHES.forEach((colour, i) =>
    block(c, colour, (i * w) / PATCHES.length, low, w / PATCHES.length + 1, bar),
  );
  for (let i = 0; i < GREYS; i++) {
    const v = Math.round(255 * (i / (GREYS - 1)) ** 1.5);
    block(c, `rgb(${v},${v},${v})`, (i * w) / GREYS, low + bar, w / GREYS + 1, bar);
  }

  const room = h - low - bar * 2;
  const left = 7 * u;
  let y = low + bar * 2 + room * 0.1;
  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.textBaseline = 'top';
  for (const size of [10, 6.6, 4.6, 3.3, 2.4]) {
    c.font = `600 ${size * u}px ${FONT}`;
    c.fillText('Fine print', left, y);
    y += size * u * 1.5;
  }
  // Lines that close in on each other until they turn to grey.
  const [top, tall] = [low + bar * 2 + room * 0.13, Math.min(room * 0.62, 36 * u)];
  for (let i = -5; i <= 5; i++)
    stroke(c, '#fff', 0.75 * u, 77 * u + i * 2.9 * u, top, 77 * u + i * 1.02 * u, top + tall);
  // Short screens have no room left for the target.
  if (room > 70 * u)
    for (let i = 5; i >= 1; i--) oval(c, i % 2 ? '#fff' : '#000', 24 * u, h - 13 * u, i * 1.7 * u);
}
