import { type Builder, groupOf, mesh } from '../carton';
import { makeLeaf } from '../leaf';
import { heavy, settle, span } from '../motion';
import { strip } from '../ribbon';
import { panel, shell, sleeve as tube } from '../shell';
import { makeTray } from '../tray';

/** It sticks for a moment, then runs. */
const pulled = (open: number) =>
  heavy(span(open, 0, 0.2), 2) * 0.04 + heavy(span(open, 0.12, 0.8), 2.4) * 0.96;

/** A stiff case with a drawer that is pulled out of the near end by a loop of ribbon. */
export const drawer: Builder = (size, box, paper) => {
  const { w, h, d, board } = size;
  const { face, side, back, plain, inner, ribbon } = paper;
  const notch = box.ribbon ? 0 : 1.1;
  const casing = mesh(
    tube({ w, h, d, board, mouth: -1, closed: true, notch }),
    face,
    side,
    inner,
    back,
    plain,
  );

  const base = { w: w - board * 2 - 0.06, h: h - board - 0.08, depth: d - board * 2 - 0.06 };
  const bin = mesh(shell({ ...base, board: 0.14, base: true }), inner);
  bin.rotation.x = Math.PI;
  bin.position.set(0, -board / 2 - 0.04, -base.depth / 2);
  const plate = mesh(panel(base.w, base.depth, 0.08), plain, plain, plain);
  plate.rotation.x = Math.PI / 2;
  plate.position.y = -h / 2 - 0.02;

  const tray = makeTray(size, box, paper, base.w - 0.34, base.h - 0.34);
  tray.group.position.y = bin.position.y;
  const deck = base.depth / 2 - 0.14;
  const den = groupOf();
  den.position.set(0, bin.position.y, -base.depth / 2 + 0.14);
  const card = { w: base.w - 0.34, h: h * 0.43 };
  const leaf = makeLeaf(paper, card.w, card.h);
  leaf.hinge.position.set(0, base.h / 2 + bin.position.y - 0.15, base.depth / 2 - 0.03);

  const slider = groupOf(bin, plate, tray.group, den, leaf.hinge);
  if (box.ribbon) {
    // A folded loop that hangs from a slot in the front.
    const loop = mesh(
      strip(
        [
          [0, 0.1],
          [0.35, 0.13],
          [1.3, 0.05],
          [1.62, -0.06],
          [1.3, -0.14],
          [0.35, -0.02],
          [0, 0.02],
        ],
        1.3,
        0,
        false,
      ),
      ribbon,
    );
    loop.rotation.z = -Math.PI / 2;
    loop.position.y = -h / 2 - 0.02;
    slider.add(loop);
  }

  const cover = groupOf(casing);
  return {
    group: groupOf(cover, slider),
    prints: {
      face: { w, h, frame: { x: 0, y: 0, w, h: h - notch * 0.7 } },
      sides: { w, h, d },
      back: { w, h, frame: { x: 0, y: 0, w, h } },
      note: { ...card, frame: { x: 0, y: 0, ...card } },
    },
    seat: tray.seat,
    den,
    lies: true,
    sticker: {
      holder: cover,
      spots: [{ at: [1.5, -h / 2, d / 2], face: [0, 0, 1], up: [0, -1, 0], over: [0, -1, 0] }],
    },
    behind: h * 0.46,
    deep: h * 0.6,
    message: leaf.hinge,
    hidden: [tray.group, leaf.hinge],
    casters: [bin, casing],
    lit: (open) => pulled(open) * 1.3,
    pose(open, lift) {
      // The view follows the drawer.
      const pull = pulled(open);
      const follow = heavy(span(open, 0.3, 0.95), 2.2);
      const out = h * 0.985;
      cover.position.y = follow * out;
      slider.position.y = (follow - pull) * out;
      leaf.pose(settle(span(open, 0.74, 1)));
      tray.group.position.z = deck + lift * 3.4;
      tray.group.rotation.x = lift * 0.26;
    },
  };
};
