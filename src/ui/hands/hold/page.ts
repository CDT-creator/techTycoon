import { status, TIME } from '../../../three/phone/fronts/face';
import { type Dress, outlineOf, type Pen, raised, type Rect, stitches, write } from './dress';

/** The parts that a page of an app is put together from, in each of the six looks. */
export interface Sheet {
  c: Pen;
  /** The picture as the player sees it. Upright it is at least 100 units wide and 140 high. */
  w: number;
  h: number;
  /** One hundredth of the short side. All sizes are given in it, so they are the same however the phone is held. */
  u: number;
  dress: Dress;
  /** What a hole in the screen takes from the left end of a phone that lies, in pixels. */
  left: number;
  /** What the hole and the line with the time take from the upper end of one that stands. */
  top: number;
  /** That line: from where to where, and the height of its middle. */
  strip: { from: number; to: number; y: number };
}

/** The time, the signal and the battery, clear of round corners and of a camera. */
export function drawStrip({ c, u, strip: { from, to, y } }: Sheet, colour: string, time = true) {
  if (time) write(c, TIME, from, y + 1.5 * u, 4.2 * u, { weight: 650, colour });
  status({ c, corner: { x: to, y } }, 3.8 * u, colour);
}

/** The ground of an app with its name, and the box that is left for what it shows. The phone stands. */
export function page(s: Sheet, title: string): Rect {
  const { c, w, h, u, dress, top } = s;
  const { dye, tone, ink } = dress;
  const fill = (colour: string | CanvasGradient, x = 0, y = 0, wide = w, tall = h) => {
    c.fillStyle = colour;
    c.fillRect(x, y, wide, tall);
  };
  /** What is left below a head of this height, down to the bar for a swipe. */
  const below = (head: number, left = 6 * u): Rect => ({
    x: left,
    y: head + 6 * u,
    w: w - left - 6 * u,
    h: h - head - 13 * u,
  });
  switch (dress.id) {
    case 'cloth': {
      const head = Math.round(top + 14 * u);
      fill('#f3ead4');
      cloth(s, 0, 0, w, head);
      fill('rgba(0,0,0,0.5)', 0, head, w, Math.max(1, Math.round(0.35 * u)));
      drawStrip(s, '#f3ead4');
      write(c, title, 6 * u, head - 4 * u, 8.4 * u, { weight: 700, colour: '#f3ead4' });
      return below(head);
    }
    case 'satin': {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f8f1de');
      g.addColorStop(1, '#e6d9ba');
      fill(g);
      const head = top + 16 * u;
      const strip = c.createLinearGradient(0, top, 0, head);
      strip.addColorStop(0, dye(0.14, 0.8));
      strip.addColorStop(0.48, dye(0.02));
      strip.addColorStop(0.52, dye(-0.05));
      strip.addColorStop(1, dye(-0.14));
      raised(c, 3 * u, u, 0.45, () => fill(strip, 0, 0, w, head));
      fill('rgba(0,0,0,0.42)', 0, 0, w, top);
      for (const y of [top + 2 * u, head - 2 * u])
        stitches(c, [0, y], [w, y], u, 'rgba(255,255,255,0.5)');
      drawStrip(s, '#fffaf0');
      raised(c, 0, Math.max(1, -0.4 * u), 0.5, () =>
        write(c, title, w / 2, top + 10.8 * u, 7.8 * u, {
          weight: 700,
          colour: dress.onDye,
          align: 'center',
        }),
      );
      return below(head);
    }
    case 'tape': {
      const head = top + 17 * u;
      fill('#fbfaf8');
      fill(dye(0), 0, 0, w, head);
      drawStrip(s, dress.onDye);
      write(c, title.toUpperCase(), 6 * u, head - 4.4 * u, 12 * u, {
        weight: 700,
        colour: dress.onDye,
        narrow: true,
      });
      return below(head);
    }
    case 'margin': {
      const head = top + 16 * u;
      fill('#fdfcfa');
      fill(dye(0), 7 * u, 0, 0.7 * u);
      drawStrip({ ...s, strip: { ...s.strip, from: Math.max(s.strip.from, 12 * u) } }, ink);
      write(c, title, 12 * u, head - 3 * u, 11 * u, { weight: 400, colour: ink });
      return below(head, 12 * u);
    }
    case 'slips': {
      const head = top + 15 * u;
      fill(tone(0.93, 0.3));
      drawStrip(s, ink);
      write(c, title, 6 * u, head - 2.6 * u, 10 * u, { weight: 700, colour: ink });
      return below(head);
    }
    case 'loom': {
      const head = top + 18 * u;
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, tone(0.2, 0.55));
      g.addColorStop(1, tone(0.1, 0.4));
      fill(g);
      drawStrip(s, ink);
      write(c, title, 6 * u, head - 3 * u, 13 * u, { weight: 600, colour: ink });
      return below(head);
    }
  }
}

/** Book cloth: threads over and under each other. */
export function cloth(
  { c, u, dress: { tone } }: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const dot = Math.max(1, Math.round(u * 0.35));
  c.fillStyle = tone(0.27, 0.55, -8);
  c.fillRect(x, y, w, h);
  c.fillStyle = tone(0.34, 0.55, -8);
  for (let i = 0; i * dot * 2 < h; i++)
    for (let j = i % 2; j * dot * 2 < w; j += 2)
      c.fillRect(x + j * dot * 2, y + i * dot * 2, dot * 2, dot);
}

/** Something to lie words on. */
export function card({ c, u, dress }: Sheet, box: Rect, on = false) {
  const { id, tone, dye, line, round } = dress;
  const shape = () => outlineOf(c, box, id === 'margin' ? 1.2 * u : round * u);
  switch (id) {
    case 'cloth':
      shape();
      c.fillStyle = on ? dye(0.16, 0.5) : '#fbf5e6';
      c.fill();
      c.lineWidth = Math.max(1, Math.round(0.35 * u));
      c.strokeStyle = on ? dye(-0.12) : line;
      return c.stroke();
    case 'satin':
      return raised(c, 1.6 * u, 0.7 * u, 0.34, () => {
        shape();
        c.fillStyle = on ? dye(0.22, 0.45) : '#fffaf0';
        c.fill();
      });
    case 'tape':
      shape();
      c.fillStyle = on ? dye(0) : tone(0.93, 0.3);
      return c.fill();
    case 'margin':
      c.fillStyle = on ? dye(0) : line;
      return c.fillRect(box.x, box.y + box.h - (on ? 0.6 : 0.3) * u, box.w, (on ? 0.6 : 0.3) * u);
    case 'slips':
      return raised(c, 2.8 * u, 0.9 * u, 0.2, () => {
        shape();
        c.fillStyle = on ? tone(0.86, 0.6, 4) : '#fffefb';
        c.fill();
      });
    case 'loom':
      shape();
      c.fillStyle = on ? dye(-0.12, 0.8) : 'rgba(255,255,255,0.09)';
      return c.fill();
  }
}

/** A button with a word on it. `on` for the one that is chosen, or that matters most. */
export function button(s: Sheet, box: Rect, label: string, on = false) {
  const { c, u, dress } = s;
  const { id, dye, onDye, ink, line, round, bold, narrow } = dress;
  const shape = () => outlineOf(c, box, id === 'loom' || id === 'slips' ? 99 * u : round * u);
  shape();
  if (id === 'satin') {
    const g = c.createLinearGradient(0, box.y, 0, box.y + box.h);
    const shades = on ? [dye(0.2, 0.8), dye(0.04), dye(-0.08)] : ['#ffffff', '#efe6d0', '#ddd0b2'];
    shades.forEach((colour, i) => g.addColorStop(i / 2, colour));
    raised(c, 1.4 * u, 0.6 * u, 0.4, () => {
      shape();
      c.fillStyle = g;
      c.fill();
    });
  } else if (id === 'margin') {
    c.lineWidth = Math.max(1, 0.4 * u);
    c.strokeStyle = on ? dye(0) : line;
    if (on) {
      c.fillStyle = dye(0);
      c.fill();
    } else c.stroke();
  } else {
    c.fillStyle = on
      ? dye(0)
      : id === 'loom'
        ? 'rgba(255,255,255,0.14)'
        : id === 'cloth'
          ? '#e2d5b6'
          : dress.tone(0.86, 0.35);
    c.fill();
    if (id === 'cloth') {
      // A hard lower edge, because four thousand colours cannot shade.
      c.fillStyle = 'rgba(0,0,0,0.3)';
      const edge = Math.max(1, Math.round(0.7 * u));
      c.fillRect(box.x, box.y + box.h - edge, box.w, edge);
    }
  }
  const size = Math.min(6.2 * u, box.h * 0.5);
  write(c, label, box.x + box.w / 2, box.y + box.h / 2 + size * 0.35, size, {
    weight: bold,
    colour: on ? onDye : ink,
    align: 'center',
    narrow,
    most: box.w - 3 * u,
  });
}

/** How much of something there is. */
export function bar({ c, u, dress }: Sheet, box: Rect, share: number, colour?: string) {
  const { id, dye, line, dark } = dress;
  const round = id === 'cloth' || id === 'tape' ? 0 : box.h / 2;
  outlineOf(c, box, round);
  c.fillStyle = dark ? 'rgba(255,255,255,0.14)' : id === 'cloth' ? '#d9ccab' : line;
  c.fill();
  const full = Math.max(round ? box.h : 0.6 * u, box.w * Math.min(1, Math.max(0, share)));
  outlineOf(c, { ...box, w: full }, round);
  c.fillStyle = colour ?? dye(0);
  c.fill();
}

export const inside = ({ x, y, w, h }: Rect, px: number, py: number, room = 0) =>
  px >= x - room && px <= x + w + room && py >= y - room && py <= y + h + room;
