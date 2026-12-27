import { dice, glow, type Paint, wash } from './sheet';

export const orbit: Paint = (s) => {
  const { c, w, h, tone, light, low } = s;
  wash(s, [
    [0, tone(0.1, 0.45, -24)],
    [1, tone(0.045, 0.35, -30)],
  ]);
  const cx = w * 0.47;
  const r = Math.min(w * 0.34, h * 0.25, (h - low) / 2.2);
  const cy = Math.max(h * 0.63, low + r * 1.1);
  const next = dice(7);
  for (let i = 0; i < 130; i++) {
    c.fillStyle = `rgba(255,255,255,${0.12 + 0.6 * next() ** 3})`;
    c.beginPath();
    c.arc(next() * w, next() * h, w * (0.0012 + 0.0022 * next() ** 2), 0, 7);
    c.fill();
  }
  glow(s, cx - r * 0.3, cy - r * 0.3, r * 2.5, [
    [0, tone(0.5, 0.9, 0, 0.4)],
    [0.45, tone(0.4, 0.9, -8, 0.14)],
    [1, tone(0.3, 0.8, -12, 0)],
  ]);
  const tilt = -0.42;
  const ellipse = (rx: number, from: number, to: number) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, rx * 0.27, tilt, from, to);
    c.stroke();
  };
  const ringSet = (from: number, to: number) => {
    for (let i = 0; i < 44; i++) {
      const k = i / 43;
      const gapped = k > 0.52 && k < 0.6;
      c.lineWidth = r * 0.02;
      c.strokeStyle = tone(
        0.88 - 0.25 * Math.abs(k - 0.35),
        0.5,
        22 - 30 * k,
        gapped ? 0.05 : 0.22 + 0.42 * Math.abs(Math.sin(k * 19)) * (1 - k * 0.5),
      );
      ellipse(r * (1.34 + 0.72 * k), from, to);
    }
  };
  ringSet(Math.PI, Math.PI * 2);
  // Planet: bands first, then light from the upper left and a thin bright edge.
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, 7);
  c.clip();
  const b = Math.min(0.74, Math.max(0.5, light));
  c.fillStyle = tone(b, 1.05);
  c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.translate(cx, cy);
  c.rotate(tilt);
  for (let i = 0; i < 15; i++) {
    const y = r * (-1 + i * 0.14 + 0.05 * next());
    c.fillStyle = tone(b + 0.16 * (next() - 0.5), 1, 26 * (next() - 0.5), 0.55);
    c.beginPath();
    c.ellipse(0, y, r * 1.15, r * (0.03 + 0.06 * next()), 0, 0, 7);
    c.fill();
  }
  c.rotate(-tilt);
  const shade = c.createRadialGradient(
    -r * 0.5,
    -r * 0.55,
    r * 0.05,
    -r * 0.28,
    -r * 0.3,
    r * 1.45,
  );
  shade.addColorStop(0, tone(0.97, 0.4, 14, 0.62));
  shade.addColorStop(0.35, tone(0.8, 0.6, 6, 0.06));
  shade.addColorStop(0.68, tone(0.12, 0.8, -20, 0.66));
  shade.addColorStop(1, tone(0.04, 0.5, -24, 0.97));
  c.fillStyle = shade;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
  ringSet(0, Math.PI);
  const moon = { x: w * 0.8, y: Math.max(h * 0.4, low + r * 0.25), r: r * 0.13 };
  const m = c.createRadialGradient(
    moon.x - moon.r * 0.5,
    moon.y - moon.r * 0.5,
    0,
    moon.x,
    moon.y,
    moon.r * 1.2,
  );
  m.addColorStop(0, tone(0.95, 0.25, 20));
  m.addColorStop(0.6, tone(0.62, 0.5, 6));
  m.addColorStop(1, tone(0.14, 0.5, -14));
  c.fillStyle = m;
  c.beginPath();
  c.arc(moon.x, moon.y, moon.r, 0, 7);
  c.fill();
};

export const prism: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.74, Math.max(0.52, light));
  // Two fans of light from opposite corners. Where they cross, they cut facets.
  const reach = Math.hypot(w, h) * 1.2;
  const fan = (
    x: number,
    y: number,
    from: number,
    to: number,
    bands: number,
    paint: (k: number, i: number) => string | CanvasGradient,
  ) => {
    for (let i = 0; i < bands; i++) {
      const [a0, a1] = [
        from + ((to - from) * i) / bands,
        from + ((to - from) * (i + 1.02)) / bands,
      ];
      c.fillStyle = paint(i / (bands - 1), i);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a0) * reach, y + Math.sin(a0) * reach);
      c.lineTo(x + Math.cos(a1) * reach, y + Math.sin(a1) * reach);
      c.fill();
    }
  };
  const [x0, y0] = [-w * 0.12, h * 1.03];
  fan(x0, y0, -Math.PI / 2 - 0.02, 0.02, 11, (k) => {
    const g = c.createRadialGradient(x0, y0, h * 0.05, x0, y0, reach * 0.92);
    const turn = 62 - 128 * k;
    const l = b + 0.12 - 0.2 * k;
    g.addColorStop(0, tone(0.97, 0.3, turn));
    g.addColorStop(0.3, tone(Math.min(0.93, l + 0.12), 1, turn));
    g.addColorStop(0.72, tone(l, 1.2, turn));
    g.addColorStop(1, tone(l - 0.2, 1.2, turn - 12));
    return g;
  });
  const [x1, y1] = [w * 1.25, -h * 0.08];
  c.globalCompositeOperation = 'soft-light';
  fan(x1, y1, Math.PI * 0.46, Math.PI * 1.02, 9, (_k, i) =>
    i % 2 ? 'rgba(255,255,255,0.62)' : 'rgba(0,0,0,0.34)',
  );
  c.globalCompositeOperation = 'screen';
  fan(x1, y1, Math.PI * 0.46, Math.PI * 1.02, 9, (k, i) => {
    const g = c.createRadialGradient(x1, y1, 0, x1, y1, reach * 0.8);
    g.addColorStop(0, tone(0.9, 0.5, 60 * k - 20, i % 2 ? 0.5 : 0.12));
    g.addColorStop(1, tone(0.5, 0.8, 60 * k - 20, 0));
    return g;
  });
};

export const halo: Paint = (s) => {
  const { c, w, h, tone, low } = s;
  wash(s, [
    [0, tone(0.07, 0.5, -20)],
    [1, tone(0.13, 0.7, -10)],
  ]);
  const cx = w / 2;
  const r = Math.min(w * 0.36, h * 0.27, (h - low) / 2.2);
  const cy = Math.max(h * 0.52, low + r * 1.1);
  glow(s, cx, cy, r * 2.6, [
    [0, tone(0.2, 0.9, 0, 0.35)],
    [0.385, tone(0.5, 1, 0, 0.55)],
    [0.6, tone(0.35, 1, -10, 0.2)],
    [1, tone(0.2, 1, -14, 0)],
  ]);
  c.globalCompositeOperation = 'lighter';
  const arcs = 180;
  for (const [width, alpha, l] of [
    [0.34, 0.05, 0.6],
    [0.2, 0.08, 0.62],
    [0.11, 0.16, 0.68],
    [0.05, 0.5, 0.78],
    [0.02, 0.9, 0.94],
  ] as const) {
    c.lineWidth = r * width;
    for (let i = 0; i < arcs; i++) {
      const a = (i / arcs) * Math.PI * 2;
      const lit = 0.5 + 0.5 * Math.sin(a * 1 - 2.2);
      c.strokeStyle = tone(l, 1 - lit * 0.45, 34 * Math.sin(a + 0.6), alpha * (0.28 + 0.72 * lit));
      c.beginPath();
      c.arc(cx, cy, r, a, a + (Math.PI * 2) / arcs + 0.002);
      c.stroke();
    }
  }
  c.globalCompositeOperation = 'source-over';
};
