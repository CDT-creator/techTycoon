import type { Face } from './face';

/** Where a finger goes on a phone that reads it through the screen: a wax seal with its lines in it. */
export function seal({ c, w, h, u, dye }: Face) {
  const [x, y, r] = [w / 2, h * 0.79, u * 7.4];
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.35)';
  c.shadowBlur = u * 2.4;
  c.shadowOffsetY = u * 0.8;
  c.fillStyle = dye(-0.04);
  c.beginPath();
  // Wax runs, so its edge is never quite round.
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const far = r * (1 + 0.03 * Math.sin(a * 5 + 1) + 0.022 * Math.sin(a * 8));
    c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  c.fill();
  c.restore();
  // The stamp has pressed its middle in.
  c.fillStyle = dye(-0.1);
  c.beginPath();
  c.arc(x, y, r * 0.78, 0, 7);
  c.fill();
  c.lineCap = 'round';
  c.lineWidth = u * 0.6;
  c.strokeStyle = dye(0.26, 0.7);
  for (let i = 0; i < 4; i++) {
    const ridge = u * (0.9 + i * 1.2);
    c.beginPath();
    c.ellipse(
      x,
      y,
      ridge * 0.84,
      ridge,
      0,
      Math.PI * (0.88 - i * 0.06),
      Math.PI * (2.12 + i * 0.06),
    );
    c.stroke();
  }
}
