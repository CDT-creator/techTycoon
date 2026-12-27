import { dice, type Paint, wash } from './sheet';

export const plain: Paint = (s) => {
  const { tone, light } = s;
  wash(s, [
    [0, tone(light + 0.035, 0.96, 3)],
    [0.55, tone(light)],
    [1, tone(light - 0.045, 1.04, -4)],
  ]);
};

export const paper: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.8, Math.max(0.48, light));
  wash(s, [
    [0, tone(b - 0.26, 1.1, -26)],
    [1, tone(b - 0.34, 1.1, -34)],
  ]);
  const layers = 7;
  const big = Math.hypot(w, h) * 0.6;
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1);
    // A sheet with a soft-edged hole, each larger than the one beneath.
    c.beginPath();
    c.rect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
    const cx = w * (0.62 - 0.1 * k);
    const cy = h * (0.6 - 0.05 * k);
    const r = w * 0.14 + big * 0.92 * k ** 1.08;
    const steps = 72;
    for (let j = steps; j >= 0; j--) {
      const a = (j / steps) * Math.PI * 2;
      const wave =
        1 +
        0.13 * Math.sin(3 * a + i * 0.9) +
        0.07 * Math.sin(5 * a - i * 1.3) +
        0.03 * Math.sin(2 * a + i);
      const x = cx + Math.cos(a) * r * wave * 0.82;
      const y = cy + Math.sin(a) * r * wave;
      if (j === steps) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.shadowColor = tone(0.14, 0.8, -30, 0.55);
    c.shadowBlur = w * 0.055;
    c.shadowOffsetX = w * 0.012;
    c.shadowOffsetY = w * 0.022;
    const l = b - 0.2 + 0.34 * k;
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, tone(Math.min(0.95, l + 0.03), 1.05 - 0.45 * k, -20 + 42 * k));
    g.addColorStop(1, tone(Math.min(0.92, l - 0.03), 1.1 - 0.45 * k, -26 + 42 * k));
    c.fillStyle = g;
    c.fill('evenodd');
  }
  c.shadowColor = 'transparent';
};

export const grid: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.76, Math.max(0.4, light));
  c.fillStyle = tone(b - 0.05, 1);
  c.fillRect(0, 0, w, h);
  const across = 5;
  const size = w / across;
  const down = Math.ceil(h / size);
  const next = dice(41);
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const x = i * size;
      const y = j * size;
      const shift = (next() - 0.5) * 0.17;
      const l = b + shift;
      const turn = shift * 130 + (next() - 0.5) * 12;
      c.fillStyle = tone(l, 1, turn);
      c.fillRect(x, y, size + 1, size + 1);
      const kind = next();
      if (kind < 0.62) {
        // A quarter or half circle in one of the corners.
        const corner = Math.floor(next() * 4);
        const cx = x + (corner % 2) * size;
        const cy = y + Math.floor(corner / 2) * size;
        c.save();
        c.beginPath();
        c.rect(x, y, size + 0.5, size + 0.5);
        c.clip();
        const step = next() > 0.45 ? 0.12 : -0.13;
        c.fillStyle = tone(l + step, 0.95, turn + step * 130);
        c.beginPath();
        c.arc(cx, cy, size, 0, 7);
        c.fill();
        if (kind < 0.24) {
          c.fillStyle = tone(l - 0.02, 1, turn - 14);
          c.beginPath();
          c.arc(cx, cy, size * 0.5, 0, 7);
          c.fill();
        }
        c.restore();
      }
    }
  wash(s, [
    [0, 'rgba(255,255,255,0.1)'],
    [0.5, 'rgba(255,255,255,0)'],
    [1, 'rgba(0,0,0,0.16)'],
  ]);
};
