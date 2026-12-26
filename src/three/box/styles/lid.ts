import { type Builder, groupOf, mesh, standBehind } from '../carton';
import { cushion, heavy, lerp, span } from '../motion';
import { shell } from '../shell';
import { makeTray } from '../tray';

const FOOT = 0.55;

/**
 * A deep lid over a base with a neck, which shows the inside colour as the lid
 * comes up. The fit is tight, so air has to creep in before it lets go.
 */
export const lid: Builder = (size, box, paper) => {
  const { w, h, d, board } = size;
  const { face, side, back, plain, inner, note } = paper;
  const neck = { w: w - board * 2 - 0.04, h: h - board * 2 - 0.04, board: 0.1 };
  const cover = d - FOOT - 0.015;

  const foot = mesh(
    shell({ w, h, depth: FOOT, board, base: true }),
    back,
    plain,
    plain,
    plain,
    plain,
  );
  foot.position.z = -d / 2;
  const inside = mesh(shell({ ...neck, depth: d - board * 2 - 0.06, base: true }), inner);
  inside.position.z = -d / 2 + board;
  foot.rotation.x = inside.rotation.x = Math.PI;
  const top = mesh(shell({ w, h, depth: cover, board }), face, side, inner, note, plain);

  const hold = groupOf(foot);
  const tray = makeTray(size, box, paper, neck.w - 0.28, neck.h - 0.28);
  const deck = d / 2 - board - 0.16;
  const den = groupOf();
  den.position.z = -d / 2 + board + 0.1;
  const rest = standBehind(size, h, cover);
  const under = { w: w - board * 2, h: h - board * 2 };

  return {
    group: groupOf(hold, inside, tray.group, den, top),
    prints: {
      face: { w, h, frame: { x: 0, y: 0, w, h } },
      sides: { w, h, d: cover },
      back: { w, h, frame: { x: 0, y: 0, w, h } },
      note: { ...under, frame: { x: 0, y: h * 0.05, w: under.w, h: h * 0.62 } },
    },
    seat: tray.seat,
    den,
    lies: true,
    sticker: {
      holder: hold,
      spots: [1, -1].map((x) => ({
        at: [(x * w) / 2, 0, -d / 2 + FOOT],
        face: [x, 0, 0],
        up: [0, 0, 1],
        ends: FOOT,
      })),
    },
    behind: h,
    deep: cover + 2,
    message: top,
    hidden: [inside, tray.group],
    casters: [foot, top],
    lit: (open) => span(open, 0.2, 0.75),
    pose(open, lift) {
      const up = cushion(span(open, 0, 0.62));
      const over = heavy(span(open, 0.5, 1), 2.4);
      const free = span(open, 0.36, 0.5) * (1 - over);
      const arc = Math.sin(over * Math.PI) * 3.4;
      top.position.set(0, lerp(0, rest.y, over), lerp(d / 2 + up * (d + 2.6), rest.z, over) + arc);
      top.rotation.set(lerp(-free * 0.05, rest.turn, over), 0, free * 0.02);
      tray.group.position.set(0, lift * 1.2, deck + lift * 3.4);
      tray.group.rotation.x = lift * 0.32;
    },
  };
};
