/** How early screens mixed the colours they lacked: neighbouring dots take turns, in fours. */
const TURNS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** What becomes of each shade at each of the sixteen turns, worked out once. */
const table = new Uint8ClampedArray(16 * 256);
for (let turn = 0; turn < 16; turn++)
  for (let v = 0; v < 256; v++) table[turn * 256 + v] = Math.floor(v / 17 + (turn + 0.5) / 16) * 17;

/** Sixteen steps of red, green and blue, which was all that a screen of 2007 had. */
export function fewColours(c: CanvasRenderingContext2D, w: number, h: number) {
  const picture = c.getImageData(0, 0, w, h);
  const { data } = picture;
  for (let y = 0, i = 0; y < h; y++) {
    const row = (y % 4) * 4;
    for (let x = 0; x < w; x++, i += 4) {
      const turn = TURNS[row + (x % 4)]! * 256;
      data[i] = table[turn + data[i]!]!;
      data[i + 1] = table[turn + data[i + 1]!]!;
      data[i + 2] = table[turn + data[i + 2]!]!;
    }
  }
  c.putImageData(picture, 0, 0);
}
