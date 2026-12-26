import type { BufferGeometry } from 'three';
import { Mesher, type Vertex } from './mesher';

const AROUND = 64;

export interface DrumShape {
  r: number;
  /** From the closed end to the open one. */
  from: number;
  to: number;
  board: number;
  /** Lowest and highest points of the whole tube, for lining up the print. */
  sheet: { bottom: number; top: number };
}

/**
 * Half of a cardboard tube: a drum closed at `from` and open at `to`, along Y.
 * Slots: front half, back half, inside wall, closed end, inside of the closed end, rim.
 */
export function drum({ r, from, to, board, sheet }: DrumShape): BufferGeometry {
  const m = new Mesher();
  const up = to > from;
  const inside = from + (up ? board : -board);
  const angles = (a: number, b: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => a + ((b - a) * i) / steps);
  const at = (a: number, radius: number, y: number) =>
    [Math.sin(a) * radius, y, Math.cos(a) * radius] as Vertex['p'];

  const half = (centre: number) => {
    const row = (y: number): Vertex[] =>
      angles(centre - Math.PI / 2, centre + Math.PI / 2, AROUND / 2).map((a) => ({
        p: at(a, r, y),
        n: [Math.sin(a), 0, Math.cos(a)],
        uv: [(a - centre) / Math.PI + 0.5, (y - sheet.bottom) / (sheet.top - sheet.bottom)],
        cm: [a * r, y],
      }));
    m.strips([row(Math.min(from, to)), row(Math.max(from, to))]);
  };
  m.use(0);
  half(0);
  m.use(1);
  half(Math.PI);

  const ring = angles(0, Math.PI * 2, AROUND);
  m.use(2);
  const wall = (y: number, light: number): Vertex[] =>
    ring.map((a) => ({
      p: at(a, r - board, y),
      n: [-Math.sin(a), 0, -Math.cos(a)],
      cm: [a * r, y],
      light,
    }));
  const middle = to + (inside - to) * 0.35;
  m.strips([wall(to, 0.95), wall(middle, 0.6), wall(inside, 0.4)], !up);

  const disc = (radius: number, y: number, facing: 1 | -1, dark: number, slot: number) => {
    m.use(slot);
    // Reads upright when the end is turned to face the viewer.
    const point = (a: number, share: number, light: number): Vertex => ({
      p: at(a, radius * share, y),
      n: [0, facing, 0],
      uv: [0.5 + (Math.sin(a) * share) / 2, 0.5 - (facing * Math.cos(a) * share) / 2],
      cm: [Math.sin(a) * radius * share, Math.cos(a) * radius * share],
      light,
    });
    m.strips([ring.map((a) => point(a, 1, dark)), ring.map((a) => point(a, 0.72, 1))], facing < 0);
    m.fan(
      ring.slice(0, -1).map((a) => point(a, 0.72, 1)),
      { p: [0, y, 0], n: [0, facing, 0], uv: [0.5, 0.5] },
      facing < 0,
    );
  };
  disc(r, from, up ? -1 : 1, 1, 3);
  disc(r - board, inside, up ? 1 : -1, 0.5, 4);
  m.use(5);
  const edge = (radius: number): Vertex[] =>
    ring.map((a) => ({ p: at(a, radius, to), n: [0, up ? 1 : -1, 0] }));
  m.strips([edge(r), edge(r - board)], !up);
  return m.build();
}

/** A plain ring standing inside the drum, over which the cap slides. */
export function collar(r: number, bottom: number, top: number, thick: number): BufferGeometry {
  const m = new Mesher();
  const angles = Array.from({ length: AROUND + 1 }, (_, i) => (i / AROUND) * Math.PI * 2);
  const wall = (radius: number, y: number, dir: 1 | -1, light: number): Vertex[] =>
    angles.map((a) => ({
      p: [Math.sin(a) * radius, y, Math.cos(a) * radius],
      n: [Math.sin(a) * dir, 0, Math.cos(a) * dir],
      // A print half as long as the way round, with its middle at the front.
      uv: [a / Math.PI + 0.5, (y - bottom) / (top - bottom)],
      cm: [a * r, y],
      light,
    }));
  m.strips([wall(r, bottom, 1, 0.8), wall(r, top, 1, 1)]);
  m.strips([wall(r - thick, bottom, -1, 0.25), wall(r - thick, top, -1, 0.9)], true);
  const rim = (radius: number): Vertex[] =>
    angles.map((a) => ({ p: [Math.sin(a) * radius, top, Math.cos(a) * radius], n: [0, 1, 0] }));
  m.strips([rim(r), rim(r - thick)]);
  return m.build();
}
