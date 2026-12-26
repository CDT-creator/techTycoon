import { CylinderGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Builder, groupOf, mesh } from '../carton';
import { heavy, lerp, settle, span, spring } from '../motion';
import { panel, shell } from '../shell';
import { makeTray } from '../tray';

/**
 * A book of thick boards round a tray. The cover is hinged at the top and folds
 * over the near side, where hidden magnets hold it until they give with a snap.
 */
export const magnetic: Builder = (size, box, paper) => {
  const { w, h, d, board } = size;
  const { face, side, back, plain, inner, note, metal } = paper;
  const tuck = 0.14;

  const under = mesh(panel(w, h, board), back, plain, inner);
  under.position.z = -d / 2;
  under.rotation.y = Math.PI;
  const spine = mesh(panel(w, d - board * 2, board), plain, plain, inner);
  spine.rotation.x = -Math.PI / 2;
  spine.position.set(0, h / 2, 0);
  const base = { w: w - tuck * 2, h: h - board * 2 - 0.04, depth: d - board * 2 };
  const bin = mesh(shell({ ...base, board: 0.14, base: true }), inner, side, inner, inner, inner);
  bin.rotation.x = Math.PI;
  bin.position.z = -d / 2 + board;

  const cover = groupOf(mesh(panel(w, h, board), face, plain, note));
  cover.children[0]!.position.set(0, -h / 2, board / 2);
  const flapLong = d - board - 0.1;
  const flap = groupOf(mesh(panel(w, flapLong, board), plain, plain, inner));
  flap.children[0]!.position.set(0, -flapLong / 2, board / 2);
  flap.position.y = -h + board / 2;
  cover.add(flap);

  // Two on the flap, two on the wall they hold on to.
  const pair = (y: number, z: number) => {
    const discs = [-1, 1].map((x) => {
      const g = new CylinderGeometry(0.42, 0.42, 0.05, 28);
      return g.rotateX(Math.PI / 2).translate(x * w * 0.3, y, z);
    });
    const merged = mergeGeometries(discs);
    discs.forEach((g) => g.dispose());
    return mesh(merged, metal);
  };
  flap.add(pair(-flapLong * 0.55, -board / 2));
  const wall = groupOf(pair(-flapLong * 0.55, 0));
  wall.position.set(0, -base.h / 2, d / 2 - board);
  wall.rotation.x = Math.PI / 2;

  const tray = makeTray(size, box, paper, base.w - 0.34, base.h - 0.34);
  const deck = d / 2 - board - 0.12;
  const den = groupOf();
  den.position.z = -d / 2 + board + 0.14;

  const hold = groupOf(bin);
  return {
    group: groupOf(under, spine, hold, wall, tray.group, den, cover),
    prints: {
      face: { w, h, frame: { x: 0, y: 0, w, h } },
      sides: { w: base.w, h: base.h, d: base.depth },
      back: { w, h, frame: { x: 0, y: 0, w, h } },
      note: { w, h, frame: { x: 0, y: h * 0.06, w, h: h * 0.62 } },
    },
    seat: tray.seat,
    den,
    lies: true,
    sticker: {
      holder: hold,
      spots: [
        {
          at: [w / 2, h * 0.08, d / 2],
          face: [1, 0, 0],
          up: [0, 0, 1],
          over: [0, 0, 1],
        },
      ],
    },
    behind: h + flapLong * 0.9,
    deep: 4.5,
    message: cover.children[0]!,
    hidden: [tray.group],
    casters: [under, cover],
    lit: (open) => span(open, 0.24, 0.7),
    pose(open, lift) {
      // The magnets hold, then give; the cover follows the hand up and settles back.
      const snap = spring(span(open, 0.02, 0.26), 2);
      const swing = heavy(span(open, 0.16, 0.92), 2.2);
      const sag = settle(span(open, 0.5, 1));
      cover.position.set(0, h / 2, d / 2 - board / 2);
      cover.rotation.x = -swing * (Math.PI / 2 + 0.26);
      flap.rotation.x = lerp(lerp(Math.PI / 2, 0.85, snap), 0.28, sag);
      tray.group.position.set(0, lift * 1.2, deck + lift * 3.4);
      tray.group.rotation.x = lift * 0.32;
    },
  };
};
