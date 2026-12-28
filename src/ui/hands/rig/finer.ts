import { type BufferGeometry, Float32BufferAttribute, type Matrix4, Vector3 } from 'three';

/** Millimetres. Between two of its points a side of the phone stays straight, so none may be longer. */
const LONGEST = 9;

/**
 * The same shape with more points along its height, so that it can be bent. A long edge is cut in half in both
 * triangles that share it, wherever it is met, so no gap opens between them.
 */
export function finer(geometry: BufferGeometry, to: Matrix4): BufferGeometry {
  // Shapes that wear several materials count their triangles, and stay as they are.
  if (geometry.groups.length) return geometry.clone();
  const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const names = Object.keys(flat.attributes);
  const sizes = names.map((name) => flat.attributes[name]!.itemSize);
  const at = names.indexOf('position');
  const start = sizes.slice(0, at).reduce((sum, n) => sum + n, 0);
  const count = flat.attributes.position!.count;
  /** All that belongs to one corner, in one row. */
  const corner = (i: number) =>
    names.flatMap((name, k) =>
      Array.from({ length: sizes[k]! }, (_, j) => flat.attributes[name]!.getComponent(i, j)),
    );
  const v = new Vector3();
  const heightOf = (row: number[]) =>
    v.set(row[start]!, row[start + 1]!, row[start + 2]!).applyMatrix4(to).y;
  const out: number[][] = [];
  for (let i = 0; i < count; i += 3) {
    const waiting = [[corner(i), corner(i + 1), corner(i + 2)]];
    while (waiting.length) {
      const triangle = waiting.pop()!;
      const heights = triangle.map(heightOf);
      const spans = [0, 1, 2].map((k) => Math.abs(heights[k]! - heights[(k + 1) % 3]!));
      const widest = spans.indexOf(Math.max(...spans));
      if (spans[widest]! <= LONGEST) {
        out.push(...triangle);
        continue;
      }
      const [a, b, c] = [0, 1, 2].map((k) => triangle[(widest + k) % 3]!) as [
        number[],
        number[],
        number[],
      ];
      const middle = a.map((n, k) => (n + b[k]!) / 2);
      waiting.push([a, middle, c], [middle, b, c]);
    }
  }
  const made = flat.clone();
  let from = 0;
  names.forEach((name, k) => {
    const size = sizes[k]!;
    const values = new Float32Array(out.length * size);
    out.forEach((row, i) => {
      for (let j = 0; j < size; j++) values[i * size + j] = row[from + j]!;
    });
    made.setAttribute(name, new Float32BufferAttribute(values, size));
    from += size;
  });
  return made;
}
