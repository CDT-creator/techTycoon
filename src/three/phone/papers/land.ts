import { dice, glow, type Paint, wash } from './sheet';

export const dunes: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.78, Math.max(0.42, light));
  const horizon = h * 0.5;
  wash(s, [
    [0, tone(b + 0.04, 0.72, -26)],
    [0.3, tone(b + 0.12, 0.72, -8)],
    [0.5, tone(Math.min(0.94, b + 0.22), 0.6, 18)],
  ]);
  const sun = { x: w * 0.69, y: horizon - w * 0.16, r: w * 0.125 };
  glow(s, sun.x, sun.y, w * 0.75, [
    [0, tone(0.97, 0.45, 26, 0.75)],
    [0.3, tone(0.93, 0.6, 22, 0.32)],
    [1, tone(0.9, 0.6, 20, 0)],
  ]);
  c.fillStyle = tone(0.975, 0.3, 28);
  c.beginPath();
  c.arc(sun.x, sun.y, sun.r, 0, 7);
  c.fill();

  // Each ridge leans to one side: a long slope in the light and a short one in shadow.
  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const near = i / (layers - 1);
    const y0 = horizon + h * (0.02 + 0.42 * near ** 1.25);
    const tall = h * (0.018 + 0.085 * near);
    const crest = w * [0.3, 0.74, 0.22, 0.86, 0.4, 0.7][i]!;
    const l = b + 0.13 - 0.36 * near;
    const lit = c.createLinearGradient(0, y0 - tall, 0, y0 + h * 0.24);
    lit.addColorStop(0, tone(l + 0.09, 0.98, 12 - 18 * near));
    lit.addColorStop(1, tone(l - 0.06, 1.05, 4 - 18 * near));
    c.fillStyle = lit;
    const foot = Math.min(w * 1.15, crest + w * 0.62);
    const ridge = () => {
      c.moveTo(-w * 0.05, y0 + tall * 0.55);
      c.bezierCurveTo(
        crest * 0.35,
        y0 + tall * 0.5,
        crest * 0.72,
        y0 - tall * 0.72,
        crest,
        y0 - tall,
      );
      c.bezierCurveTo(
        crest + w * 0.12,
        y0 - tall * 0.7,
        foot - w * 0.24,
        y0 + tall * 0.62,
        foot,
        y0 + tall * 0.5,
      );
      c.bezierCurveTo(foot + w * 0.2, y0 + tall * 0.4, w * 1.05, y0 + tall * 0.1, w * 1.1, y0);
    };
    c.beginPath();
    ridge();
    c.lineTo(w * 1.1, h);
    c.lineTo(-w * 0.05, h);
    c.fill();

    const shade = c.createLinearGradient(crest - w * 0.12, 0, foot, 0);
    shade.addColorStop(0, tone(l - 0.13, 1.08, -14, 0.95));
    shade.addColorStop(0.45, tone(l - 0.08, 1.08, -10, 0.75));
    shade.addColorStop(1, tone(l - 0.04, 1.05, -6, 0));
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(crest, y0 - tall);
    c.bezierCurveTo(
      crest + w * 0.12,
      y0 - tall * 0.7,
      foot - w * 0.24,
      y0 + tall * 0.62,
      foot,
      y0 + tall * 0.5,
    );
    c.bezierCurveTo(
      foot - w * 0.1,
      y0 + tall * 1.7,
      crest + w * 0.02,
      y0 + tall * 2.3,
      crest - w * 0.16,
      y0 + tall * 3.1,
    );
    c.bezierCurveTo(
      crest + w * 0.07,
      y0 + tall * 1.4,
      crest - w * 0.05,
      y0 + tall * 0.1,
      crest,
      y0 - tall,
    );
    c.fill();
  }
};

export const peaks: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.72, Math.max(0.44, light));
  wash(s, [
    [0, tone(b + 0.02, 0.8, -20)],
    [0.34, tone(b + 0.18, 0.7, 2)],
    [0.62, tone(Math.min(0.95, b + 0.3), 0.45, 30)],
  ]);
  c.fillStyle = tone(0.98, 0.2, 30);
  c.beginPath();
  c.arc(w * 0.3, h * 0.36, w * 0.09, 0, 7);
  c.fill();
  glow(s, w * 0.3, h * 0.36, w * 0.5, [
    [0, tone(0.97, 0.4, 28, 0.5)],
    [1, tone(0.95, 0.4, 28, 0)],
  ]);
  const next = dice(23);
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const near = i / (layers - 1);
    const base = h * (0.6 + 0.3 * near);
    const l = b + 0.17 - 0.42 * near;
    const count = [4, 3, 3, 4, 5][i]!;
    const tops = Array.from({ length: count }, (_, k) => ({
      x: w * ((k + 0.2 + 0.6 * next()) / count),
      y: base - h * (0.07 + 0.11 * next()) * (1.25 - 0.5 * near),
      half: (w / count) * (0.85 + 0.35 * next()),
    }))
      .sort((p, q) => p.y - q.y)
      .reverse();
    for (const t of tops) {
      const foot = base + h * 0.05;
      const fall = foot - t.y;
      const side = (dir: number) => {
        c.moveTo(t.x, t.y);
        for (let k = 1; k <= 5; k++)
          c.lineTo(
            t.x + dir * t.half * (k / 5) * (1 + 0.1 * (next() - 0.5)),
            t.y + fall * (k / 5 + 0.05 * (next() - 0.5)),
          );
      };
      // Lit face, then the shaded face with a jagged edge down the middle.
      c.fillStyle = tone(l + 0.05, 0.9, 6 - 24 * near);
      c.beginPath();
      side(-1);
      c.lineTo(t.x + t.half, foot);
      c.lineTo(t.x, t.y);
      c.fill();
      c.fillStyle = tone(l - 0.075, 1, -4 - 24 * near);
      c.beginPath();
      side(1);
      for (let k = 4; k >= 1; k--)
        c.lineTo(
          t.x + t.half * (0.1 + (k % 2 ? 0.16 : -0.1)) * (k / 4),
          t.y + fall * (k / 5) * 1.05,
        );
      c.closePath();
      c.fill();
      if (i < 3) {
        c.fillStyle = tone(0.97, 0.18, 20, 0.92 - 0.2 * i);
        c.beginPath();
        const cap = fall * 0.26;
        const slope = t.half / fall;
        c.moveTo(t.x, t.y);
        c.lineTo(t.x - cap * slope, t.y + cap);
        c.lineTo(t.x - cap * slope * 0.45, t.y + cap * 0.8);
        c.lineTo(t.x - cap * slope * 0.1, t.y + cap * 1.25);
        c.lineTo(t.x + cap * slope * 0.35, t.y + cap * 0.75);
        c.lineTo(t.x + cap * slope * 0.9, t.y + cap * 0.98);
        c.fill();
      }
    }
    c.fillStyle = tone(l - 0.02, 0.95, -24 * near);
    c.fillRect(0, base + h * 0.045, w, h);
    // Mist settles in the valley in front of each range.
    const mist = c.createLinearGradient(0, base - h * 0.05, 0, base + h * 0.09);
    mist.addColorStop(0, tone(b + 0.26, 0.5, 14, 0));
    mist.addColorStop(1, tone(b + 0.26 - 0.3 * near, 0.6, 10 - 16 * near, 0.5));
    c.fillStyle = mist;
    c.fillRect(0, base - h * 0.05, w, h);
  }
  c.fillStyle = tone(b - 0.34, 0.9, -28);
  for (let i = 0; i < 34; i++) {
    const x = (w * (i + next())) / 33;
    const tall = h * (0.03 + 0.045 * next());
    const y = h * (0.975 + 0.02 * next());
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const at = y - tall * (0.22 * k);
      const half = tall * (0.21 - 0.042 * k);
      c.moveTo(x - half, at);
      c.lineTo(x, at - tall * 0.4);
      c.lineTo(x + half, at);
    }
    c.fill();
  }
  c.fillRect(0, h * 0.97, w, h);
};
