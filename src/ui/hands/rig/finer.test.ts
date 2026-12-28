import { BoxGeometry, Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { finer } from './finer';

/** The surface of a shape, added up from its triangles. */
function areaOf(positions: ArrayLike<number>) {
  const at = (i: number) => new Vector3().fromArray(positions as number[], i * 3);
  let area = 0;
  for (let i = 0; i < positions.length / 3; i += 3)
    area +=
      at(i + 1)
        .sub(at(i))
        .cross(at(i + 2).sub(at(i)))
        .length() / 2;
  return area;
}

it('gives a long shape more points, and leaves its surface as it was', () => {
  const bar = new BoxGeometry(60, 140, 8);
  bar.clearGroups();
  const made = finer(bar, new Matrix4());
  const { position, normal, uv } = made.attributes;
  expect(position!.count).toBeGreaterThan(400);
  expect(normal!.count).toBe(position!.count);
  expect(uv!.count).toBe(position!.count);
  expect(areaOf(position!.array)).toBeCloseTo(
    areaOf(bar.toNonIndexed().attributes.position!.array),
    1,
  );
  // Every corner that was made has a twin in the triangle next to it, so nothing gapes.
  const seen = new Map<string, number>();
  for (let i = 0; i < position!.count; i++) {
    const key = [0, 1, 2].map((k) => position!.getComponent(i, k).toFixed(3)).join();
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  expect(Math.min(...seen.values())).toBeGreaterThan(2);
});
