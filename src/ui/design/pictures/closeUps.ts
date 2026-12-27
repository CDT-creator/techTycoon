import { area, block, oval, type Pen, shape, stroke, upright } from './brushes';
import { dice } from './painted';

/** A daisy with a visitor, from 4 cm away. 100 across is about 30 mm. */
export function paintDaisy(c: Pen) {
  c.fillStyle = upright(c, -40, 40, [0, '#8fb35c'], [1, '#33602f']);
  c.fillRect(-60, -50, 120, 100);
  for (const [x, y, r] of [
    [-44, -26, 13],
    [40, -30, 17],
    [46, 22, 12],
    [-36, 30, 16],
  ] as const)
    oval(c, 'rgba(214,232,150,0.28)', x, y, r);
  area(c, '#4b7f3a', 'M6 4 16 50 24 50 12 2');
  for (const back of [true, false])
    for (let i = 0; i < 13; i++) {
      const a = ((i + (back ? 0.5 : 0)) / 13) * Math.PI * 2;
      c.save();
      c.rotate(a);
      oval(c, back ? '#d5d8dd' : '#f3f1ec', 0, -23, 5.1, 14);
      oval(c, back ? '#e2e3e6' : '#ffffff', -1, -23, 3.2, 13);
      stroke(c, 'rgba(120,130,150,0.25)', 0.35, 0.8, -12, 1.2, -33);
      c.restore();
    }
  oval(c, '#c98512', 0, 1, 11.5);
  oval(c, '#f2b62a', 0, 0, 11);
  const roll = dice(11);
  for (let i = 0; i < 230; i++) {
    const [a, r] = [i * 2.39996, 10.4 * Math.sqrt(i / 230)];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    oval(c, '#b9730c', x + 0.15, y + 0.2, 0.42);
    oval(c, roll() > 0.4 ? '#ffd45a' : '#f7c238', x, y, 0.38);
  }
  c.save();
  c.translate(13, -10);
  c.rotate(0.5);
  oval(c, 'rgba(60,60,80,0.25)', 1, 1.6, 7.4, 5.6);
  for (const x of [-3.4, 0, 3.4])
    for (const s of [-1, 1]) stroke(c, '#1d1a1c', 0.5, x, s * 4, x + 0.5, s * 6.6, x + 1.6, s * 7);
  oval(c, '#1d1a1c', -6.4, 0, 2.7, 3);
  oval(c, '#ffffff', -7.4, -1.6, 0.6, 0.8);
  oval(c, '#ffffff', -7.4, 1.6, 0.6, 0.8);
  oval(c, '#a81f1a', 0, 0, 6.6, 5.4);
  oval(c, '#e23a2c', -0.5, -0.8, 5.9, 4.4);
  stroke(c, '#1d1a1c', 0.45, -6, 0, 6.4, 0);
  for (const [x, y] of [
    [-2.6, -2.4],
    [2, -2.9],
    [-2.6, 2.4],
    [2, 2.9],
    [4.4, -0.9],
  ] as const)
    oval(c, '#1d1a1c', x, y, 1.05);
  oval(c, 'rgba(255,255,255,0.65)', -2, -3, 1.7, 0.6, -0.2);
  c.restore();
}

/** Pollen on a thread, at thirty times life size. */
export function paintPollen(c: Pen) {
  c.fillStyle = upright(c, -40, 40, [0, '#5d3a5e'], [1, '#2b1b38']);
  c.fillRect(-60, -50, 120, 100);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 26; i++) {
      const x = -58 + i * 4.8;
      const y = 26 - k * 20 + Math.sin(i * 0.5 + k) * 3;
      c.save();
      c.translate(x, y);
      c.rotate(-0.72);
      block(c, ['#7d4b86', '#93589c', '#6d3f78'][k]!, -2.2, -7, 4.4, 14, 2.2);
      block(c, 'rgba(255,220,250,0.28)', -1.6, -6, 1.1, 12, 0.5);
      c.restore();
    }
  const roll = dice(3);
  for (const [x, y, r] of [
    [-18, 2, 15],
    [16, -13, 12],
    [21, 17, 9.5],
    [-38, -22, 8],
    [44, 3, 7],
  ] as const) {
    oval(c, 'rgba(20,8,30,0.4)', x + 2, y + 3, r * 1.08);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      shape(
        c,
        '#e0a02a',
        x + dx * r * 1.17,
        y + dy * r * 1.17,
        x + dx * r * 0.97 - dy * r * 0.09,
        y + dy * r * 0.97 + dx * r * 0.09,
        x + dx * r * 0.97 + dy * r * 0.09,
        y + dy * r * 0.97 - dx * r * 0.09,
      );
    }
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffe58a');
    g.addColorStop(0.6, '#f2b62a');
    g.addColorStop(1, '#b06f10');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 26; i++) {
      const [a, d] = [roll() * 6.3, Math.sqrt(roll()) * r * 0.86];
      oval(
        c,
        'rgba(150,90,10,0.5)',
        x + Math.cos(a) * d + 0.3,
        y + Math.sin(a) * d + 0.3,
        r * 0.055,
      );
      oval(c, 'rgba(255,240,170,0.9)', x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.05);
    }
  }
}
