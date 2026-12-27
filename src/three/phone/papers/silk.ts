import { glow, type Paint, wash } from './sheet';

export const ribbon: Paint = (s) => {
  const { c, w, h, tone } = s;
  wash(s, [
    [0, tone(0.17, 0.6, -24)],
    [1, tone(0.07, 0.45, -34)],
  ]);
  glow(s, w * 0.62, h * 0.55, w * 1.1, [
    [0, tone(0.4, 0.8, -14, 0.6)],
    [1, tone(0.2, 0.7, -24, 0)],
  ]);
  c.translate(w / 2, h / 2);
  c.rotate(-0.36);
  // A sheet of silk made of threads. Each sways a little later than the one
  // before, so the sheet folds over itself wherever they bunch together.
  const long = Math.hypot(w, h) * 1.1;
  const threads = 100;
  const steps = 26;
  const sway = (t: number, k: number) => t * 7.6 + 2.2 + k * 2.3 + 0.6 * Math.sin(t * 5 + 1);
  const x = (t: number, k: number) =>
    w * (0.3 * Math.sin(sway(t, k)) + (k - 0.5) * 0.3 + 0.16 * Math.sin(t * 5.2 + 0.4));
  for (let i = 0; i < threads; i++) {
    const k = i / threads;
    const g = c.createLinearGradient(0, -long / 2, 0, long / 2);
    for (let j = 0; j <= 11; j++) {
      const t = j / 11;
      const facing = Math.cos(sway(t, k));
      const lit = Math.abs(Math.cos(sway(t, k) - 0.55));
      const l = facing > 0 ? 0.36 + 0.5 * lit ** 2.4 : 0.24 + 0.4 * lit ** 2;
      g.addColorStop(
        t,
        tone(Math.min(0.94, l), facing > 0 ? 1.05 : 1.2, facing > 0 ? 26 * lit - 6 : -26),
      );
    }
    c.fillStyle = g;
    c.beginPath();
    for (let j = 0; j <= steps; j++) c.lineTo(x(j / steps, k), long * (j / steps - 0.5));
    for (let j = steps; j >= 0; j--)
      c.lineTo(x(j / steps, k + 1.6 / threads), long * (j / steps - 0.5));
    c.fill();
  }
};

export const bloom: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.76, Math.max(0.5, light));
  wash(s, [
    [0, tone(b - 0.1, 0.95, -26)],
    [0.5, tone(b + 0.06, 0.85, -10)],
    [1, tone(b + 0.12, 0.7, 14)],
  ]);
  glow(s, w * 0.5, h * 0.9, w * 1.15, [
    [0, tone(0.95, 0.5, 24, 0.85)],
    [1, tone(0.9, 0.5, 20, 0)],
  ]);
  const cx = w * 0.5;
  const cy = h * 1.04;
  const long = Math.min(h * 0.6, w * 1.18);
  c.shadowColor = tone(0.22, 0.8, -14, 0.34);
  const rings = [
    { count: 6, reach: 1, wide: 0.34, shift: 0 },
    { count: 7, reach: 0.83, wide: 0.27, shift: 0 },
    { count: 6, reach: 0.62, wide: 0.21, shift: 0 },
    { count: 5, reach: 0.42, wide: 0.15, shift: 0 },
  ];
  rings.forEach(({ count, reach, wide, shift }, ring) => {
    const order = Array.from({ length: count + 1 }, (_, i) => (i + shift) / count - 0.5).sort(
      (p, q) => Math.abs(q) - Math.abs(p),
    );
    for (const at of order) {
      const length = long * reach * (1 - 0.16 * Math.abs(at));
      const half = long * wide;
      c.save();
      c.translate(cx, cy);
      c.rotate(at * Math.PI * 1.04);
      c.shadowBlur = w * 0.05;
      c.shadowOffsetY = -w * 0.008;
      const g = c.createLinearGradient(0, 0, 0, -length);
      const l = b + 0.13 - ring * 0.02;
      g.addColorStop(0, tone(b - 0.24, 1.15, -18));
      g.addColorStop(0.45, tone(l - 0.09, 1.1, -6 + ring * 7));
      g.addColorStop(1, tone(Math.min(0.94, l + 0.1), 0.75, 10 + ring * 8));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-half * 0.6, -length * 0.3, -half * 1.15, -length * 0.82, 0, -length);
      c.bezierCurveTo(half * 1.15, -length * 0.82, half * 0.6, -length * 0.3, 0, 0);
      c.fill();
      c.shadowColor = 'transparent';
      // Half of every petal turns away from the light.
      const fold = c.createLinearGradient(0, 0, half * 0.8, 0);
      fold.addColorStop(0, tone(b - 0.12, 1.1, -14, 0.34));
      fold.addColorStop(1, tone(b, 1, -10, 0));
      c.fillStyle = fold;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(half * 0.1, -length * 0.5, 0, -length);
      c.bezierCurveTo(half * 1.15, -length * 0.82, half * 0.6, -length * 0.3, 0, 0);
      c.fill();
      c.restore();
    }
  });
};
