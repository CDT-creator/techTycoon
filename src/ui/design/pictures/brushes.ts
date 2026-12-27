/** A few strokes that every painted picture is made of. */
export type Pen = CanvasRenderingContext2D;

export const shape = (c: Pen, colour: string, ...points: number[]) => {
  c.fillStyle = colour;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.fill();
};
/** The same from path data, for shapes with many corners. */
export const area = (c: Pen, colour: string, path: string, x = 0, y = 0) => {
  c.save();
  c.translate(x, y);
  c.fillStyle = colour;
  c.fill(new Path2D(path));
  c.restore();
};
export const oval = (
  c: Pen,
  colour: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
  turn = 0,
) => {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
export const block = (
  c: Pen,
  colour: string,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 0,
) => {
  c.fillStyle = colour;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
export const stroke = (c: Pen, colour: string, width: number, ...points: number[]) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.stroke();
};
export const upright = (c: Pen, top: number, low: number, ...stops: [number, string][]) => {
  const g = c.createLinearGradient(0, top, 0, low);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};
