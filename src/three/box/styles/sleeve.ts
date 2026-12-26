import { type Builder, groupOf, mesh } from '../carton';
import { makeLeaf } from '../leaf';
import { heavy, lerp, settle, span } from '../motion';
import { shell, sleeve as tube } from '../shell';
import { makeTray } from '../tray';

/** Radius of the thumb cut-out. The print keeps clear of it. */
const NOTCH = 1.1;
const slid = (open: number) => heavy(span(open, 0, 0.62), 2.6);

/** A printed cover that slides off the top of a plain, coloured tray. */
export const sleeve: Builder = (size, box, paper) => {
  const { w, h, d, board } = size;
  const { face, side, back, inner, edge } = paper;
  const outside = mesh(
    tube({ w, h, d, board, mouth: -1, notch: NOTCH }),
    face,
    side,
    inner,
    back,
    edge,
  );

  const base = { w: w - board * 2 - 0.05, h: h - 0.06, depth: d - board * 2 - 0.05 };
  const bin = mesh(shell({ ...base, board: 0.12, base: true }), inner);
  bin.rotation.x = Math.PI;
  bin.position.z = -d / 2 + board + 0.025;
  const top = bin.position.z + base.depth;

  const tray = makeTray(size, box, paper, base.w - 0.3, base.h - 0.3);
  const deck = top - 0.16;
  const den = groupOf();
  den.position.z = bin.position.z + 0.12;
  const card = { w: base.w - 0.3, h: h * 0.43 };
  const leaf = makeLeaf(paper, card.w, card.h);
  leaf.hinge.position.set(0, base.h / 2 - 0.13, top - 0.02);

  const cover = groupOf(outside);
  return {
    group: groupOf(cover, bin, tray.group, den, leaf.hinge),
    prints: {
      face: { w, h, frame: { x: 0, y: 0, w, h: h - NOTCH * 0.7 } },
      sides: { w, h, d },
      back: { w, h, frame: { x: 0, y: 0, w, h } },
      note: { ...card, frame: { x: 0, y: 0, ...card } },
    },
    seat: tray.seat,
    den,
    lies: true,
    sticker: {
      holder: cover,
      spots: [{ at: [0, h / 2, d / 2], face: [0, 0, 1], up: [0, 1, 0], over: [0, 1, 0] }],
    },
    behind: h,
    deep: d + 2.6,
    message: leaf.hinge,
    hidden: [tray.group, leaf.hinge],
    casters: [bin, outside],
    lit: (open) => slid(open) * 1.3,
    pose(open, lift) {
      const slide = slid(open);
      const stand = heavy(span(open, 0.52, 0.94), 2.4);
      const out = h * 1.04;
      cover.position.set(
        0,
        lerp(slide * out, h / 2 + d / 2 + 2.4, stand),
        lerp(0, h / 2 - d / 2, stand) + Math.sin(stand * Math.PI) * 1.5,
      );
      cover.rotation.x = (stand * Math.PI) / 2;
      leaf.pose(settle(span(open, 0.62, 1)));
      tray.group.position.set(0, lift * 0.6, deck + lift * 3.4);
      tray.group.rotation.x = lift * 0.26;
    },
  };
};
