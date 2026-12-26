import type { PhoneDesign } from '../../design/types';
import type { ProfilePoint } from '../solid';

/**
 * Works out the cross-section of the body once, so the back, frame, glass,
 * screen, camera and keys all agree on where the surface is.
 */
export interface BodyShape {
  width: number;
  height: number;
  radius: number;
  /** Half the thickness. */
  half: number;
  back: ProfilePoint[];
  frame: ProfilePoint[];
  glass: ProfilePoint[];
  /** Depth of the front surface at a distance in from the edge. */
  frontZ(inset: number): number;
  /** Depth of the back surface (negative) at a distance in from the edge. */
  backZ(inset: number): number;
  /** Stretches of the frame profile that are cut bright, by the number of their first point. */
  cuts: number[];
  /** Range of the side wall that is flat enough to carry keys and ports. */
  wall: { from: number; to: number };
}

interface Edge {
  /** How far the curve reaches in over the face. */
  reach: number;
  /** How far it drops down the side. */
  drop: number;
  chamfer: boolean;
  /** The chamfer is polished after the frame is finished. */
  cut?: boolean;
  /** Share of the curve that belongs to the glass or back rather than the frame. */
  share: number;
}

const STEPS = 8;
const GAP = 0.07;

function edges(design: PhoneDesign): { front: Edge; back: Edge } {
  const t = design.body.thickness;
  const small: Edge = { reach: 0.55, drop: 0.55, chamfer: false, share: 0 };
  const soft: Edge = { reach: t * 0.42, drop: t * 0.42, chamfer: false, share: 0 };
  const cut: Edge = { reach: 0.75, drop: 0.75, chamfer: true, cut: true, share: 0 };
  const angled: Edge = { reach: t * 0.24, drop: t * 0.34, chamfer: true, share: 0 };
  const base = {
    flat: { front: small, back: small },
    round: { front: soft, back: soft },
    chamfer: { front: cut, back: cut },
    bevel: { front: small, back: angled },
    waterfall: {
      front: { reach: 4.6, drop: t * 0.36, chamfer: false, share: 0.8 },
      back: { reach: 4.6, drop: t * 0.36, chamfer: false, share: 0.8 },
    },
  }[design.body.profile];
  let { front, back } = base;
  const curl = design.display.curve;
  if (curl > 0.02)
    front = {
      reach: Math.max(front.reach, 1.2 + curl * 5),
      drop: Math.max(front.drop, t * (0.1 + curl * 0.3)),
      chamfer: false,
      share: 0.85,
    };
  const bow = design.body.backCurve;
  if (bow > 0.02)
    back = {
      reach: Math.max(back.reach, 1.2 + bow * 9),
      drop: Math.max(back.drop, t * (0.1 + bow * 0.34)),
      chamfer: false,
      share: 0.85,
    };
  return { front, back };
}

/** Curve from the face (inset = reach, height 0) to the side (inset 0, height -drop). */
function curve(e: Edge): { inset: number; down: number }[] {
  if (e.chamfer)
    return [
      { inset: e.reach, down: 0 },
      { inset: 0, down: e.drop },
    ];
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const a = (i / STEPS) * (Math.PI / 2);
    return { inset: e.reach * (1 - Math.sin(a)), down: e.drop * (1 - Math.cos(a)) };
  });
}

function heightAt(points: { inset: number; down: number }[], inset: number): number {
  if (inset >= points[0]!.inset) return 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    if (inset <= a.inset && inset >= b.inset) {
      const f = a.inset === b.inset ? 0 : (a.inset - inset) / (a.inset - b.inset);
      return a.down + (b.down - a.down) * f;
    }
  }
  return points[points.length - 1]!.down;
}

export function bodyShape(design: PhoneDesign): BodyShape {
  const { width, height, thickness } = design.body;
  const half = thickness / 2;
  const { front, back } = edges(design);
  const f = curve(front);
  const b = curve(back);
  const cutF = f.length > 2 ? Math.round((f.length - 1) * front.share) : 0;
  const cutB = b.length > 2 ? Math.round((b.length - 1) * back.share) : 0;

  const panel: ProfilePoint[] = b
    .slice(0, cutB + 1)
    .map((p) => ({ inset: p.inset + GAP, z: -half + p.down + GAP * 0.6 }))
    .reverse();
  // Run back to front: from the side of the panel inwards is reversed for caps.
  const backProfile = [...panel].reverse();
  const glassProfile: ProfilePoint[] = f
    .slice(0, cutF + 1)
    .map((p) => ({ inset: p.inset + GAP, z: half - p.down - GAP * 0.6 }))
    .reverse();

  const frame: ProfilePoint[] = [
    { inset: b[cutB]!.inset + 1.4, z: -half + b[cutB]!.down + 0.35, sharp: true },
    ...b.slice(cutB).map((p, i) => ({
      inset: p.inset,
      z: -half + p.down,
      sharp: i === 0 || back.chamfer,
    })),
    ...f
      .slice(cutF)
      .reverse()
      .map((p, i, all) => ({
        inset: p.inset,
        z: half - p.down,
        sharp: i === all.length - 1 || front.chamfer,
      })),
    { inset: f[cutF]!.inset + 1.4, z: half - f[cutF]!.down - 0.35, sharp: true },
  ];

  // Skirts, so the panels have a visible thickness beside the seam.
  const back0 = backProfile[backProfile.length - 1]!;
  const glass0 = glassProfile[0]!;
  return {
    width,
    height,
    radius: design.body.radius,
    half,
    back: [...backProfile, { inset: back0.inset, z: back0.z + 0.3, sharp: true }].map(
      (p, i, all) => (i === all.length - 2 ? { ...p, sharp: true } : p),
    ),
    frame,
    glass: [
      { inset: glass0.inset, z: glass0.z - 0.3, sharp: true },
      { ...glass0, sharp: true },
      ...glassProfile.slice(1),
    ],
    frontZ: (inset) => half - heightAt(f, inset - GAP) - GAP * 0.6,
    backZ: (inset) => -half + heightAt(b, inset - GAP) + GAP * 0.6,
    cuts: [back.cut ? 1 : 0, front.cut ? frame.length - 3 : 0].filter(Boolean),
    wall: { from: -half + back.drop, to: half - front.drop },
  };
}

/** Must match the corners made by `outline`. */
const SQUIRCLE = 2.5;

/** Distance in from the edge of the body, following its soft corners exactly. */
export function insetAt(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  const qx = Math.abs(x) - width / 2 + r;
  const qy = Math.abs(y) - height / 2 + r;
  if (qx <= 0 || qy <= 0) return r - Math.max(qx, qy);
  return r - Math.pow(Math.pow(qx, SQUIRCLE) + Math.pow(qy, SQUIRCLE), 1 / SQUIRCLE);
}
