import {
  type Face,
  font,
  type Front,
  type Hang,
  lifted,
  say,
  status,
  TIME,
  tug,
  veil,
} from './face';

/** As wide as the screen, and the line its words stand on. */
function figuresOn({ c, w, h }: Pick<Face, 'c' | 'w' | 'h'>) {
  c.font = font(100, 600);
  const size = Math.min((w * 88) / c.measureText(TIME).width, h * 0.24);
  return { size, y: h * 0.15 + size * 0.72 };
}

/** 2023: figures as wide as the screen, and a silk ribbon threaded through the nought. */
export const loom: Front = {
  low(on) {
    const { size, y } = figuresOn(on);
    return y + size * 0.62;
  },
  hangs,
  paint,
};
/** It goes through the nought of the time. */
function hangs(on: Pick<Face, 'c' | 'w' | 'h'>): Hang & { left: number; nought: number } {
  const { c, w } = on;
  const { size, y } = figuresOn(on);
  c.font = font(size, 600);
  const [all, one, nought] = [TIME, '1', '0'].map((s) => c.measureText(s).width) as [
    number,
    number,
    number,
  ];
  const left = (w - all) / 2;
  return {
    left,
    nought,
    middle: left + one + nought / 2,
    wide: nought * 0.42,
    end: y + size * 0.62,
  };
}
function paint(f: Face) {
  const { c, h, u, day, ink } = f;
  veil(f, h * 0.55);
  status(f, u * 3.8, ink(0.95));
  const { size, y } = figuresOn(f);
  const { left, nought, middle, wide, end } = hangs(f);
  const figures = () => say(f, TIME, left, y, size, { weight: 600, colour: ink(0.98) });
  figures();
  silk(f, middle, wide, y - size * 0.6, end);
  // The upper bow of the nought lies over the ribbon again.
  c.save();
  c.beginPath();
  c.rect(middle - nought / 2, y - size, nought, size * 0.62);
  c.clip();
  figures();
  c.restore();
  const beside = middle + wide / 2 + u * 5;
  say(f, day, beside, y + size * 0.27, u * 5.4, { weight: 600 });
  say(f, '12:30  Lunch with Priya', beside, y + size * 0.27 + u * 8, u * 4.6);
}

/** Hangs loosely from the edge or the camera, then straight down through the figure. */
function silk(f: Face, middle: number, wide: number, straight: number, end: number) {
  const { c, u, dye, eyelet } = f;
  const [x0, y0] = [eyelet ?? middle - u * 5, -u * 2];
  const bend = (straight - y0) * 0.55;
  const sway = (straight + end) / 2 + u * 6;
  const [l0, r0] = [x0 - wide / 2, x0 + wide / 2];
  const [l, r] = [middle - wide / 2, middle + wide / 2];
  const outline = () => {
    c.beginPath();
    c.moveTo(l0, y0);
    c.bezierCurveTo(l0, y0 + bend, l, straight - bend, l, straight);
    c.quadraticCurveTo(l - u * 1.4, sway, l, end);
    c.lineTo(middle, end - wide * 0.4);
    c.lineTo(r, end);
    c.quadraticCurveTo(r - u * 1.4, sway, r, straight);
    c.bezierCurveTo(r, straight - bend, r0, y0 + bend, r0, y0);
    c.closePath();
  };
  lifted(f, u * 2.4, u * 0.9, 0.35, () => {
    outline();
    c.fillStyle = dye(0);
    c.fill();
  });
  c.save();
  outline();
  c.clip();
  const sheen = c.createLinearGradient(x0, y0, middle + wide, end);
  for (let i = 0; i <= 14; i++) {
    const wave = Math.sin(i * 0.95 + 0.4);
    sheen.addColorStop(i / 14, dye(0.13 * wave, 1.1 - 0.15 * wave, 14 * wave));
  }
  c.fillStyle = sheen;
  c.fillRect(0, y0, middle + wide * 2, end - y0);
  c.restore();
  tug(f, middle, end - wide * 0.62, wide * 0.16);
}
