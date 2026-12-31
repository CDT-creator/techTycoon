import type { AppId } from './apps';
import { type Dress, outlineOf, type Pen, raised, stitches } from './dress';

/** One pictogram for each app, on a grid of 24. Strokes and fills only, so that few dots will do. */
type Draw = (c: Pen, ink: string, paper: string) => void;
const dot = (c: Pen, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const line = (c: Pen, wide: number, ...points: number[]) => {
  c.lineWidth = wide;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.stroke();
};

const signs: Record<AppId, Draw> = {
  // A button with four holes, and the thread through two of them.
  game(c, ink, paper) {
    c.fillStyle = ink;
    dot(c, 12, 12, 9.6);
    c.fillStyle = paper;
    for (const [x, y] of [
      [8.8, 8.8],
      [15.2, 8.8],
      [8.8, 15.2],
      [15.2, 15.2],
    ] as const)
      dot(c, x, y, 1.9);
    c.strokeStyle = paper;
    line(c, 1.5, 8.8, 15.2, 15.2, 8.8);
  },
  // A tape measure with its tongue out.
  measure(c, ink, paper) {
    c.fillStyle = ink;
    c.beginPath();
    c.roundRect(3, 3.5, 14.5, 14.5, [7, 7, 2, 2]);
    c.fill();
    c.fillRect(3, 18, 19, 3.2);
    c.fillStyle = paper;
    dot(c, 10.2, 10.7, 3.4);
    for (const x of [13, 16, 19]) c.fillRect(x, 18, 0.9, 1.9);
  },
  // The sun over the edge of the day.
  day(c, ink) {
    c.fillStyle = c.strokeStyle = ink;
    c.beginPath();
    c.arc(12, 16, 5.4, Math.PI, 0);
    c.fill();
    line(c, 1.9, 2.5, 19.4, 21.5, 19.4);
    for (const a of [-150, -120, -90, -60, -30]) {
      const [x, y] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      line(c, 1.9, 12 + x * 8.4, 16 + y * 8.4, 12 + x * 11, 16 + y * 11);
    }
  },
  camera(c, ink, paper) {
    c.fillStyle = ink;
    c.beginPath();
    c.roundRect(2.4, 6.4, 19.2, 13.4, 2.2);
    c.roundRect(7.8, 3.8, 8.4, 4, 1.4);
    c.fill();
    c.fillStyle = paper;
    dot(c, 12, 13, 4.7);
    c.fillStyle = ink;
    dot(c, 12, 13, 2.7);
  },
  song(c, ink) {
    c.fillStyle = c.strokeStyle = ink;
    c.beginPath();
    c.ellipse(7, 18, 3.4, 2.6, -0.35, 0, 7);
    c.ellipse(17.4, 16, 3.4, 2.6, -0.35, 0, 7);
    c.fill();
    line(c, 1.9, 9.8, 17.4, 9.8, 5.6, 20.2, 3.6, 20.2, 15.4);
    line(c, 2.6, 9.8, 6.6, 20.2, 4.6);
  },
  // A receiver, as nobody has held one for years.
  call(c, ink) {
    c.fillStyle = c.strokeStyle = ink;
    c.save();
    c.translate(12, 12);
    c.rotate(-Math.PI / 4);
    c.beginPath();
    c.roundRect(-10.6, -4.4, 6.4, 7.8, 2);
    c.roundRect(4.2, -4.4, 6.4, 7.8, 2);
    c.fill();
    c.lineWidth = 3.6;
    c.beginPath();
    c.arc(0, 4.6, 10.4, Math.PI * 1.2, Math.PI * 1.8);
    c.stroke();
    c.restore();
  },
  // A slip of paper with something on it.
  write(c, ink, paper) {
    c.fillStyle = ink;
    c.beginPath();
    c.roundRect(2.4, 3.6, 19.2, 13.4, 2.4);
    c.moveTo(6, 16);
    c.lineTo(6, 21.8);
    c.lineTo(12, 16);
    c.fill();
    c.strokeStyle = paper;
    line(c, 1.8, 6.6, 8.2, 17.4, 8.2);
    line(c, 1.8, 6.6, 12.4, 13.6, 12.4);
  },
  // Its papers: a sheet with a turned corner.
  about(c, ink, paper) {
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(5, 2.5);
    c.lineTo(15, 2.5);
    c.lineTo(19.5, 7);
    c.lineTo(19.5, 21.5);
    c.lineTo(5, 21.5);
    c.fill();
    c.strokeStyle = paper;
    line(c, 1.7, 8.4, 10, 16, 10);
    line(c, 1.7, 8.4, 13.8, 16, 13.8);
    line(c, 1.7, 8.4, 17.6, 13, 17.6);
  },
};

export function sign(
  c: Pen,
  id: AppId,
  x: number,
  y: number,
  size: number,
  ink: string,
  paper: string,
) {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 24, size / 24);
  signs[id](c, ink, paper);
  c.restore();
}

/** Turns of the hue that set them apart where a look has colours for them. */
const TURNS: Record<AppId, number> = {
  game: 0,
  measure: 60,
  day: 130,
  camera: 190,
  song: 250,
  about: 310,
  call: 160,
  write: 30,
};

/** The tile an app is opened by, in the look of the year. */
export function tile(
  c: Pen,
  dress: Dress,
  id: AppId,
  x: number,
  y: number,
  size: number,
  down: boolean,
) {
  const { dye, onDye, tone } = dress;
  const box = { x: x - size / 2, y: y - size / 2, w: size, h: size };
  const put = (paint: string, paper: string, share = 0.62) =>
    sign(c, id, x, y, size * share, paint, paper);
  switch (dress.id) {
    case 'cloth': {
      const edge = Math.max(1, Math.round(size * 0.035));
      c.fillStyle = 'rgba(0,0,0,0.42)';
      c.fillRect(box.x + edge, box.y + edge * 2, size, size);
      c.fillStyle = down ? '#e2d5b6' : '#f3ead4';
      c.fillRect(box.x, box.y, size, size);
      c.strokeStyle = dye(-0.12);
      c.lineWidth = edge;
      c.strokeRect(box.x + edge * 2.5, box.y + edge * 2.5, size - edge * 5, size - edge * 5);
      return put(id === 'game' ? dye(-0.04) : '#46301f', '#f3ead4');
    }
    case 'satin': {
      raised(c, size * 0.09, size * 0.05, 0.55, () => {
        const g = c.createLinearGradient(0, box.y, 0, box.y + size);
        const t = TURNS[id];
        g.addColorStop(0, tone(0.78, 1.1, t));
        g.addColorStop(0.49, tone(0.58, 1.2, t));
        g.addColorStop(0.51, tone(0.5, 1.25, t));
        g.addColorStop(1, tone(0.4, 1.2, t));
        outlineOf(c, box, size * 0.18);
        c.fillStyle = g;
        c.fill();
      });
      const seam = size * 0.08;
      stitches(
        c,
        [box.x + size * 0.18, box.y + seam],
        [box.x + size * 0.82, box.y + seam],
        size * 0.03,
        'rgba(255,255,255,0.6)',
      );
      raised(c, size * 0.03, size * 0.025, 0.5, () => put('#fffdf6', tone(0.42, 1.2, TURNS[id])));
      return down ? shade(c, box, size * 0.18) : undefined;
    }
    case 'tape': {
      c.fillStyle = tone(down ? 0.42 : 0.52, 1.15, TURNS[id]);
      c.fillRect(box.x - size * 0.12, box.y, size * 1.24, size);
      return put('#ffffff', c.fillStyle, 0.56);
    }
    case 'margin': {
      outlineOf(c, box, size / 2);
      c.fillStyle = down ? dye(0) : 'rgba(255,255,255,0.94)';
      c.fill();
      return put(down ? onDye : dye(-0.06), down ? dye(0) : '#ffffff', 0.52);
    }
    case 'slips': {
      raised(c, size * 0.13, size * 0.05, 0.26, () => {
        outlineOf(c, box, size * 0.26);
        c.fillStyle = tone(down ? 0.84 : 0.95, 0.5, TURNS[id]);
        c.fill();
      });
      return put(tone(0.42, 1.15, TURNS[id]), tone(0.95, 0.5, TURNS[id]), 0.56);
    }
    case 'loom': {
      const g = c.createLinearGradient(box.x, box.y, box.x + size, box.y + size);
      for (let i = 0; i <= 6; i++) {
        const wave = Math.sin(i * 1.1 + TURNS[id] / 50);
        g.addColorStop(i / 6, tone(0.42 + 0.13 * wave, 1.1, TURNS[id] * 0.6 + 14 * wave));
      }
      outlineOf(c, box, size * 0.34);
      c.fillStyle = g;
      c.fill();
      put('#fffdfa', tone(0.4, 1, TURNS[id] * 0.6), 0.54);
      return down ? shade(c, box, size * 0.34) : undefined;
    }
  }
}
function shade(c: Pen, box: { x: number; y: number; w: number; h: number }, round: number) {
  outlineOf(c, box, round);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.fill();
}
