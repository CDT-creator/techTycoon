import { cameraLayout } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import { bodyShape } from '../../three/phone/shape';

/** How far in from an end the curve of the edge can reach, in millimetres. */
const REACH = 11;
const STEPS = 44;

/**
 * The phone seen from its right side as one SVG path, from the same
 * cross-section as the 3D body. Millimetres, with the back on the left at 0, the
 * top at 0 and Y down. The camera bump runs to the left of 0.
 */
export function edgePath(design: PhoneDesign): string {
  const shape = bodyShape(design);
  const { height } = design.body;
  // Closer together near the edge, where it curves the most.
  const insets = Array.from({ length: STEPS + 1 }, (_, i) => REACH * (i / STEPS) ** 2);
  const front = insets.map((n) => [shape.frontZ(n) + shape.half, n] as const);
  const back = insets.map((n) => [shape.backZ(n) + shape.half, n] as const);
  const down = (points: (readonly [number, number])[]) =>
    points.map(([x, y]) => [x, height - y] as const);
  const round = [...back.toReversed(), ...front, ...down(front).toReversed(), ...down(back)];
  const at = (n: number) => String(Math.round(n * 100) / 100);
  const body = `M${round.map(([x, y]) => `${at(x)} ${at(y)}`).join('L')}Z`;
  const bumps = bumpsOf(design).map(
    ({ from, to }) =>
      `M${at(-design.camera.bump)} ${at(from)}H0V${at(to)}H${at(-design.camera.bump)}Z`,
  );
  return [body, ...bumps].join('');
}

/** Where the raised parts of the camera start and end, down from the top. */
function bumpsOf(design: PhoneDesign): { from: number; to: number }[] {
  if (design.camera.bump < 0.05) return [];
  const { plates, lenses } = cameraLayout(design);
  const middle = design.body.height / 2;
  const parts = plates.length
    ? plates.map((p) => ({ from: middle - p.y - p.height / 2, to: middle - p.y + p.height / 2 }))
    : lenses.map((l) => ({ from: middle - l.y - l.r, to: middle - l.y + l.r }));
  // Lenses side by side look like one from here.
  return parts
    .sort((a, b) => a.from - b.from)
    .reduce<typeof parts>((done, p) => {
      const last = done.at(-1);
      if (last && p.from <= last.to) last.to = Math.max(last.to, p.to);
      else done.push({ ...p });
      return done;
    }, []);
}
